
const mongoose = require("mongoose");
const Order = require("../models/Order");
const Book = require("../models/Book");
const Coupon = require("../models/Coupon");
const SSLCommerzPayment = require("sslcommerz-lts");

// Calculate coupon discount.
const calculateDiscount = (coupon, amount) => {
  let discount =
    coupon.discountType === "percentage"
      ? (amount * coupon.discountValue) / 100
      : coupon.discountValue;

  if (coupon.maxDiscount !== null) {
    discount = Math.min(discount, coupon.maxDiscount);
  }

  return Math.round(Math.min(discount, amount) * 100) / 100;
};

// Create SSLCommerz instance.
const getSSLCommerz = () => {
  const storeId = process.env.SSLCOMMERZ_STORE_ID;
  const storePassword = process.env.SSLCOMMERZ_STORE_PASSWORD;

  if (!storeId || !storePassword) {
    throw new Error("SSLCommerz credentials are missing.");
  }

  const isLive =
    String(process.env.SSLCOMMERZ_IS_LIVE).toLowerCase() === "true";

  return new SSLCommerzPayment(storeId, storePassword, isLive);
};

// Verify transaction directly with SSLCommerz.
const validateTransaction = async (valId, order) => {
  if (!valId) {
    throw new Error("Missing SSLCommerz validation ID.");
  }

  const sslcz = getSSLCommerz();
  const result = await sslcz.validate({ val_id: valId });

  if (!result) {
    throw new Error("Empty SSLCommerz validation response.");
  }

  const validStatus = ["VALID", "VALIDATED"].includes(
    String(result.status).toUpperCase()
  );

  const matchingTransaction =
    String(result.tran_id) === String(order.transactionId);
    const matchingValidationId =
  String(result.val_id) === String(valId);

  const paidAmount = Number(result.amount);

  const matchingAmount =
    Number.isFinite(paidAmount) &&
    Number.isFinite(Number(order.totalAmount)) &&
    paidAmount.toFixed(2) === Number(order.totalAmount).toFixed(2);

  const matchingCurrency =
    String(result.currency).toUpperCase() === "BDT";

  // Only risk level 0 is accepted automatically.
  const safeTransaction = String(result.risk_level) === "0";

  if (
  !validStatus ||
  !matchingTransaction ||
  !matchingValidationId ||
  !matchingAmount ||
  !matchingCurrency ||
  !safeTransaction
)
 {
    throw new Error("SSLCommerz payment verification failed.");
  }

  return result;
};

// Complete paid order exactly once.
const completePaidOrder = async (orderId) => {
  const session = await mongoose.startSession();

  try {
    let completedOrder;

    await session.withTransaction(async () => {
      const order = await Order.findById(orderId).session(session);

      if (!order) {
        throw new Error("Order not found.");
      }

      // Prevent duplicate stock and coupon updates.
      if (order.paymentStatus === "Paid") {
        completedOrder = order;
        return;
      }

      if (order.paymentStatus !== "Unpaid") {
        throw new Error("This order is not awaiting payment.");
      }

      // Reduce book stock after verified payment.
      for (const item of order.items) {
        const stockUpdate = await Book.updateOne(
          {
            _id: item.book,
            stock: { $gte: item.quantity },
          },
          {
            $inc: { stock: -item.quantity },
          },
          { session }
        );

        if (stockUpdate.modifiedCount !== 1) {
          throw new Error(`Not enough stock for ${item.title}.`);
        }
      }

      // Increase coupon usage only once.
      if (order.couponCode) {
        const couponUpdate = await Coupon.updateOne(
          {
            code: order.couponCode,
            $or: [
              { usageLimit: null },
              {
                $expr: {
                  $lt: ["$usedCount", "$usageLimit"],
                },
              },
            ],
          },
          {
            $inc: { usedCount: 1 },
          },
          { session }
        );

        if (couponUpdate.modifiedCount !== 1) {
          throw new Error("Coupon usage limit has been reached.");
        }
      }

// Payment and delivery status are separate.
order.paymentStatus = "Paid";
order.status = "Processing";

// Update each book's individual delivery status.
for (const item of order.items) {
  item.status = "Processing";
}

await order.save({ session });


      completedOrder = order;
    });

    return completedOrder;
  } finally {
    await session.endSession();
  }
};

// Initiate SSLCommerz payment.
const initiatePayment = async (req, res) => {
  let order;

  try {
    const {
      items,
      phone,
      address,
      city,
      postcode,
      couponCode,
    } = req.body;

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        message: "Your cart is empty.",
      });
    }

    if (
      typeof phone !== "string" ||
      !/^[0-9]{11}$/.test(phone.trim())
    ) {
      return res.status(400).json({
        message: "Please provide a valid 11-digit phone number.",
      });
    }

    if (
      typeof address !== "string" ||
      typeof city !== "string" ||
      typeof postcode !== "string" ||
      !address.trim() ||
      !city.trim() ||
      !postcode.trim()
    ) {
      return res.status(400).json({
        message: "Please provide your complete delivery address.",
      });
    }

    const backendUrl = process.env.BACKEND_URL?.replace(/\/+$/, "");
    const frontendUrl = process.env.FRONTEND_URL?.replace(/\/+$/, "");

    if (!backendUrl || !frontendUrl) {
      return res.status(500).json({
        message: "Backend or frontend URL is missing.",
      });
    }

    // Check SSLCommerz credentials before creating an order.
    const sslcz = getSSLCommerz();

    let subtotal = 0;
    const orderItems = [];

    // Calculate prices using database values.
    for (const item of items) {
      if (!mongoose.Types.ObjectId.isValid(item.book)) {
        return res.status(400).json({
          message: "Invalid book ID.",
        });
      }

      const quantity = Number(item.quantity);

      if (!Number.isInteger(quantity) || quantity < 1) {
        return res.status(400).json({
          message: "Invalid book quantity.",
        });
      }

      const book = await Book.findById(item.book);

      if (!book) {
        return res.status(404).json({
          message: "A book in your cart could not be found.",
        });
      }

      if (book.stock < quantity) {
        return res.status(400).json({
          message: `${book.title} does not have enough stock.`,
        });
      }

      const price = Number(book.price);

      orderItems.push({
      book: book._id,
      vendorId: book.vendorId || null,
      title: book.title,
       price,
      quantity,
   });

      subtotal += price * quantity;
    }

    subtotal = Number(subtotal.toFixed(2));

    let discountAmount = 0;
    let appliedCouponCode = null;

    // Validate coupon using server-calculated subtotal.
    if (
      typeof couponCode === "string" &&
      couponCode.trim()
    ) {
      const normalizedCode = couponCode.trim().toUpperCase();

      const coupon = await Coupon.findOne({
        code: normalizedCode,
      });

      if (!coupon || !coupon.isActive) {
        return res.status(400).json({
          message: "Invalid or inactive coupon.",
        });
      }

      if (coupon.expiryDate <= new Date()) {
        return res.status(400).json({
          message: "Coupon has expired.",
        });
      }

      if (
        coupon.usageLimit !== null &&
        coupon.usedCount >= coupon.usageLimit
      ) {
        return res.status(400).json({
          message: "Coupon usage limit reached.",
        });
      }

      if (subtotal < coupon.minOrderAmount) {
        return res.status(400).json({
          message: `Minimum order amount is ${coupon.minOrderAmount} BDT.`,
        });
      }

      discountAmount = calculateDiscount(coupon, subtotal);
      appliedCouponCode = coupon.code;
    }

    const totalAmount = Number(
      (subtotal - discountAmount).toFixed(2)
    );

    if (totalAmount < 10 || totalAmount > 500000) {
      return res.status(400).json({
        message: "Payment amount must be between 10 and 500000 BDT.",
      });
    }

    // Create unpaid order.
    order = await Order.create({
      user: req.user.id,
      items: orderItems,
      subtotal,
      couponCode: appliedCouponCode,
      discountAmount,
      totalAmount,
      status: "Pending",
      paymentStatus: "Unpaid",
      deliveryAddress: {
        address: address.trim(),
        city: city.trim(),
        postcode: postcode.trim(),
        phone: phone.trim(),
      },
    });

    const transactionId = `BV${order._id}`;

    order.transactionId = transactionId;
    await order.save();

    const paymentData = {
      total_amount: totalAmount,
      currency: "BDT",
      tran_id: transactionId,

      success_url: `${backendUrl}/api/payment/success`,
      fail_url: `${backendUrl}/api/payment/fail`,
      cancel_url: `${backendUrl}/api/payment/cancel`,
      ipn_url: `${backendUrl}/api/payment/ipn`,

      shipping_method: "Courier",
      product_name: "BookVerse Book Order",
      product_category: "Books",
      product_profile: "general",

      cus_name: req.user.name || "BookVerse Customer",
      cus_email: req.user.email || "customer@example.com",
      cus_add1: address.trim(),
      cus_city: city.trim(),
      cus_postcode: postcode.trim(),
      cus_country: "Bangladesh",
      cus_phone: phone.trim(),

      ship_name: req.user.name || "BookVerse Customer",
      ship_add1: address.trim(),
      ship_city: city.trim(),
      ship_postcode: postcode.trim(),
      ship_country: "Bangladesh",
    };

    const result = await sslcz.init(paymentData);

    if (!result || !result.GatewayPageURL) {
      console.error("SSLCommerz initiation response:", result);

      order.paymentStatus = "Failed";
      await order.save();

      return res.status(502).json({
        message: "Could not create an SSLCommerz payment session.",
      });
    }

    return res.status(200).json({
      message: "Payment session created.",
      paymentUrl: result.GatewayPageURL,
      orderId: order._id,
      subtotal,
      discountAmount,
      totalAmount,
      couponCode: appliedCouponCode,
    });
  } catch (error) {
    console.error("SSLCommerz initiation error:", error);

    // Keep an ambiguous initiation failure Unpaid.
    // The provider may have created a session despite a network timeout.

    return res.status(500).json({
      message: "Payment initiation failed. Please check your orders before retrying.",
    });
  }
};

// Successful payment callback.
const paymentSuccess = async (req, res) => {
  const frontendUrl = process.env.FRONTEND_URL;

  try {
    const transactionId = req.body.tran_id;
    const valId = req.body.val_id;

    if (!transactionId || !valId) {
      return res.redirect(`${frontendUrl}/payment/failed`);
    }

    const order = await Order.findOne({
      transactionId,
    });

    if (!order) {
      return res.redirect(`${frontendUrl}/payment/failed`);
    }

    // Never trust the browser callback alone.
    await validateTransaction(valId, order);
    await completePaidOrder(order._id);

    return res.redirect(
      `${frontendUrl}/payment/success?orderId=${order._id}`
    );
  } catch (error) {
    console.error("SSLCommerz success verification error:", error);

    return res.redirect(`${frontendUrl}/payment/failed`);
  }
};

// Failed payment callback.
// Does not modify payment status without verification.
const paymentFail = async (req, res) => {
  return res.redirect(
    `${process.env.FRONTEND_URL}/payment/failed`
  );
};

// Cancelled payment callback.
// Does not modify payment status without verification.
const paymentCancel = async (req, res) => {
  return res.redirect(
    `${process.env.FRONTEND_URL}/payment/cancelled`
  );
};

// Server-to-server IPN notification.
const paymentIPN = async (req, res) => {
  try {
    const transactionId = req.body.tran_id;
    const valId = req.body.val_id;

    if (!transactionId || !valId) {
      return res.status(400).send("Missing transaction information.");
    }

    const order = await Order.findOne({
      transactionId,
    });

    if (!order) {
      return res.status(404).send("Order not found.");
    }

    // Validate directly with SSLCommerz.
    await validateTransaction(valId, order);

    // Update order only after successful validation.
    await completePaidOrder(order._id);

    return res.status(200).send("Payment verified.");
  } catch (error) {
    console.error("SSLCommerz IPN verification error:", error);

    return res.status(400).send("Payment could not be verified.");
  }
};

module.exports = {
  initiatePayment,
  paymentSuccess,
  paymentFail,
  paymentCancel,
  paymentIPN,
};
