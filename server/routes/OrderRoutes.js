const express = require("express");
const mongoose = require("mongoose");

const Order = require("../models/Order");
const Book = require("../models/Book");
const {
  protect,
  adminOnly,
  vendorOnly,
} = require("../middleware/authMiddleware");

const router = express.Router();

// ===============================
// PLACE ORDER
// POST /api/orders
// ===============================

router.post("/", protect, async (req, res) => {
  const session = await mongoose.startSession();

  try {
    const { items } = req.body;

    // Validate cart
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        message: "Your cart is empty",
      });
    }

    session.startTransaction();

    const orderItems = [];
    let totalAmount = 0;

    for (const item of items) {
      // Validate item
      if (!item.book) {
        await session.abortTransaction();

        return res.status(400).json({
          message: "Invalid book in order",
        });
      }

      const quantity = Number(item.quantity);

      if (!Number.isInteger(quantity) || quantity <= 0) {
        await session.abortTransaction();

        return res.status(400).json({
          message: "Invalid quantity",
        });
      }

      // Find book
      const book = await Book.findById(item.book).session(session);

      if (!book) {
        await session.abortTransaction();

        return res.status(404).json({
          message: `Book not found: ${item.title || "Unknown book"}`,
        });
      }

      // Check stock
      if (book.stock <= 0) {
        await session.abortTransaction();

        return res.status(400).json({
          message: `${book.title} is out of stock`,
        });
      }

      if (quantity > book.stock) {
        await session.abortTransaction();

        return res.status(400).json({
          message: `Not enough stock for ${book.title}. Available stock: ${book.stock}`,
        });
      }

      // Add item to order
      orderItems.push({
      book: book._id,
       vendorId: book.vendorId || null,
      title: book.title,
      price: book.price,
      quantity,
    });

      totalAmount += book.price * quantity;

      // Decrease stock
      book.stock -= quantity;

      await book.save({ session });
    }

    // Create order
    const order = await Order.create(
      [
        {
          user: req.user.id,
          items: orderItems,
          totalAmount,
          status: "Pending",
        },
      ],
      { session }
    );

    await session.commitTransaction();

    res.status(201).json({
      message: "Order placed successfully",
      order: order[0],
    });
  } catch (error) {
    await session.abortTransaction();

    console.error("PLACE ORDER ERROR:", error);

    res.status(500).json({
      message: "Failed to place order",
      error: error.message,
    });
  } finally {
    session.endSession();
  }
});

// ===============================
// GET MY ORDERS
// GET /api/orders/my-orders
// ===============================

router.get("/my-orders", protect, async (req, res) => {
  try {
    const orders = await Order.find({
      user: req.user.id,
    }).sort({ createdAt: -1 });

    res.status(200).json(orders);
  } catch (error) {
    console.error("MY ORDERS ERROR:", error);

    res.status(500).json({
      message: "Failed to fetch orders",
      error: error.message,
    });
  }
});

// ===============================
// GET MY VENDOR ORDERS
// GET /api/orders/vendor/my-orders
// ===============================

router.get("/vendor/my-orders", protect, vendorOnly, async (req, res) => {
  try {
    const orders = await Order.find({
      "items.vendorId": req.vendor._id,
      paymentStatus: "Paid",
    })
      .populate("user", "name email")
      .sort({ createdAt: -1 });

    // Return only this vendor's items from each order.
    const vendorOrders = orders.map((order) => {
      const vendorItems = order.items.filter(
        (item) =>
          item.vendorId &&
          item.vendorId.toString() === req.vendor._id.toString()
      );

      return {
        _id: order._id,
        customer: order.user,
        items: vendorItems,
        deliveryAddress: order.deliveryAddress,
        paymentStatus: order.paymentStatus,
        createdAt: order.createdAt,
      };
    });

    res.status(200).json(vendorOrders);
  } catch (error) {
    console.error("VENDOR ORDERS ERROR:", error);

    res.status(500).json({
      message: "Failed to fetch vendor orders",
    });
  }
});

// ===============================
// UPDATE VENDOR ITEM STATUS
// PUT /api/orders/vendor/:orderId/items/:itemId
// ===============================

router.put(
  "/vendor/:orderId/items/:itemId",
  protect,
  vendorOnly,
  async (req, res) => {
    try {
      const { status } = req.body;

      const allowedStatuses = [
        "Processing",
        "Shipped",
        "Delivered",
      ];

      if (!allowedStatuses.includes(status)) {
        return res.status(400).json({
          message: "Invalid item status",
        });
      }

      const order = await Order.findOne({
        _id: req.params.orderId,
        paymentStatus: "Paid",
        "items.vendorId": req.vendor._id,
      });

      if (!order) {
        return res.status(404).json({
          message: "Vendor order not found",
        });
      }

      const item = order.items.id(req.params.itemId);

      if (
        !item ||
        !item.vendorId ||
        item.vendorId.toString() !== req.vendor._id.toString()
      ) {
        return res.status(404).json({
          message: "Your product was not found in this order",
        });
      }

      const statusOrder = [
        "Pending",
        "Processing",
        "Shipped",
        "Delivered",
      ];

      const currentIndex = statusOrder.indexOf(item.status);
      const nextIndex = statusOrder.indexOf(status);

      if (currentIndex === -1 || nextIndex !== currentIndex + 1) {
        return res.status(400).json({
          message: "Invalid status transition",
        });
      }

      item.status = status;

      await order.save();

      res.status(200).json({
        message: "Item status updated successfully",
        item,
      });
    } catch (error) {
      console.error("VENDOR ITEM STATUS ERROR:", error);

      res.status(500).json({
        message: "Failed to update item status",
      });
    }
  }
);

// ===============================
// GET VENDOR SALES SUMMARY
// GET /api/orders/vendor/summary
// ===============================

router.get("/vendor/summary", protect, vendorOnly, async (req, res) => {
  try {
    const COMMISSION_RATE = 0.10;

    const orders = await Order.find({
      "items.vendorId": req.vendor._id,
      paymentStatus: "Paid",
    });

    let totalBooksSold = 0;
    let grossSales = 0;

    for (const order of orders) {
      for (const item of order.items) {
        if (
          item.vendorId &&
          item.vendorId.toString() === req.vendor._id.toString() &&
          item.status !== "Cancelled"
        ) {
          totalBooksSold += item.quantity;
          grossSales += item.price * item.quantity;
        }
      }
    }

    const platformCommission = grossSales * COMMISSION_RATE;
    const vendorEarnings = grossSales - platformCommission;

    res.status(200).json({
      totalBooksSold,
      grossSales: Number(grossSales.toFixed(2)),
      commissionRate: COMMISSION_RATE * 100,
      platformCommission: Number(platformCommission.toFixed(2)),
      vendorEarnings: Number(vendorEarnings.toFixed(2)),
      currency: "BDT",
    });
  } catch (error) {
    console.error("VENDOR SUMMARY ERROR:", error);

    res.status(500).json({
      message: "Failed to calculate vendor earnings",
    });
  }
});
// ===============================
// GET ALL ORDERS - ADMIN
// GET /api/orders
// ===============================

router.get("/", protect, adminOnly, async (req, res) => {
  try {
    const orders = await Order.find()
      .populate("user", "name email")
      .sort({ createdAt: -1 });

    res.status(200).json(orders);
  } catch (error) {
    console.error("GET ORDERS ERROR:", error);

    res.status(500).json({
      message: "Failed to fetch orders",
      error: error.message,
    });
  }
});

// ===============================
// UPDATE ORDER STATUS - ADMIN
// PUT /api/orders/:id
// ===============================

router.put("/:id", protect, adminOnly, async (req, res) => {
  try {
    const { status } = req.body;

    const allowedStatuses = [
      "Pending",
      "Processing",
      "Shipped",
      "Delivered",
      "Cancelled",
    ];

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        message: "Invalid order status",
      });
    }

    const order = await Order.findByIdAndUpdate(
      req.params.id,
      { status },
      {
        new: true,
        runValidators: true,
      }
    );

    if (!order) {
      return res.status(404).json({
        message: "Order not found",
      });
    }

    res.status(200).json({
      message: "Order status updated successfully",
      order,
    });
  } catch (error) {
    console.error("UPDATE ORDER ERROR:", error);

    res.status(500).json({
      message: "Failed to update order",
      error: error.message,
    });
  }
});

module.exports = router;