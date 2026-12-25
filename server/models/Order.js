
const mongoose = require("mongoose");

const orderSchema = new mongoose.Schema(
  {
    // Customer who placed the order
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    // Ordered books
    items: [
      {
        book: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Book",
          required: true,
        },

        // Vendor who owns this book
        vendorId: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Vendor",
          default: null,
        },

        title: {
          type: String,
          required: true,
        },

        price: {
          type: Number,
          required: true,
        },

        quantity: {
          type: Number,
          required: true,
          min: 1,
        },

        // Individual book delivery status
        status: {
          type: String,
          enum: [
            "Pending",
            "Processing",
            "Shipped",
            "Delivered",
            "Cancelled",
          ],
          default: "Pending",
        },
      },
    ],

    // Total amount before discount
    subtotal: {
      type: Number,
      min: 0,
    },

    // Applied coupon code
    couponCode: {
      type: String,
      default: null,
      trim: true,
      uppercase: true,
    },

    // Discount amount
    discountAmount: {
      type: Number,
      default: 0,
      min: 0,
    },

    // Final amount after discount
    totalAmount: {
      type: Number,
      required: true,
      min: 0,
    },

    // Overall order delivery status (admin-managed)
    status: {
      type: String,
      enum: [
        "Pending",
        "Processing",
        "Shipped",
        "Delivered",
        "Cancelled",
      ],
      default: "Pending",
    },

    // Payment status
    paymentStatus: {
      type: String,
      enum: ["Unpaid", "Paid", "Failed"],
      default: "Unpaid",
    },

    // Payment transaction ID
    transactionId: {
      type: String,
      default: null,
    },

    // Customer delivery information
    deliveryAddress: {
      address: {
        type: String,
        trim: true,
      },

      city: {
        type: String,
        trim: true,
      },

      postcode: {
        type: String,
        trim: true,
      },

      phone: {
        type: String,
        trim: true,
      },
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model("Order", orderSchema);
