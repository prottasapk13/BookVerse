
const express = require("express");
const Coupon = require("../models/Coupon");
const { protect, adminOnly } = require("../middleware/authMiddleware");

const router = express.Router();

// CREATE COUPON - ADMIN
// POST /api/coupons
router.post("/", protect, adminOnly, async (req, res) => {
  try {
    const {
      code,
      discountType,
      discountValue,
      minOrderAmount,
      maxDiscount,
      usageLimit,
      expiryDate,
    } = req.body;

    if (!code || !expiryDate || !discountValue) {
      return res.status(400).json({
        message: "Code, discount value and expiry date are required",
      });
    }

    const normalizedCode = code.trim().toUpperCase();

    const existingCoupon = await Coupon.findOne({
      code: normalizedCode,
    });

    if (existingCoupon) {
      return res.status(400).json({
        message: "Coupon code already exists",
      });
    }

    const type = discountType || "percentage";

    if (!["percentage", "fixed"].includes(type)) {
      return res.status(400).json({
        message: "Invalid discount type",
      });
    }

    const value = Number(discountValue);

    if (
      !Number.isFinite(value) ||
      value <= 0 ||
      (type === "percentage" && value > 100)
    ) {
      return res.status(400).json({
        message: "Invalid discount value",
      });
    }

    const expiry = new Date(expiryDate);

    if (Number.isNaN(expiry.getTime()) || expiry <= new Date()) {
      return res.status(400).json({
        message: "Expiry date must be in the future",
      });
    }

    const minimum = Number(minOrderAmount ?? 0);
    const maximum =
      maxDiscount === undefined || maxDiscount === null || maxDiscount === ""
        ? null
        : Number(maxDiscount);

    const limit =
      usageLimit === undefined || usageLimit === null || usageLimit === ""
        ? null
        : Number(usageLimit);

    if (!Number.isFinite(minimum) || minimum < 0) {
      return res.status(400).json({
        message: "Invalid minimum order amount",
      });
    }

    if (maximum !== null && (!Number.isFinite(maximum) || maximum < 0)) {
      return res.status(400).json({
        message: "Invalid maximum discount",
      });
    }

    if (limit !== null && (!Number.isInteger(limit) || limit < 1)) {
      return res.status(400).json({
        message: "Invalid usage limit",
      });
    }

    const coupon = await Coupon.create({
      code: normalizedCode,
      discountType: type,
      discountValue: value,
      minOrderAmount: minimum,
      maxDiscount: maximum,
      usageLimit: limit,
      expiryDate: expiry,
    });

    res.status(201).json({
      message: "Coupon created successfully",
      coupon,
    });
  } catch (error) {
    console.error("CREATE COUPON ERROR:", error);

    res.status(500).json({
      message: "Failed to create coupon",
    });
  }
});

// GET ALL COUPONS - ADMIN
// GET /api/coupons
router.get("/", protect, adminOnly, async (req, res) => {
  try {
    const coupons = await Coupon.find().sort({ createdAt: -1 });

    res.status(200).json(coupons);
  } catch (error) {
    console.error("GET COUPONS ERROR:", error);

    res.status(500).json({
      message: "Failed to fetch coupons",
    });
  }
});

// APPLY / VALIDATE COUPON
// POST /api/coupons/validate
router.post("/validate", protect, async (req, res) => {
  try {
    const { code, orderAmount } = req.body;

    const amount = Number(orderAmount);

    if (
      !code ||
      !Number.isFinite(amount) ||
      amount <= 0
    ) {
      return res.status(400).json({
        message: "Valid coupon code and order amount are required",
      });
    }

    const coupon = await Coupon.findOne({
      code: code.trim().toUpperCase(),
    });

    if (!coupon || !coupon.isActive) {
      return res.status(404).json({
        message: "Invalid or inactive coupon",
      });
    }

    if (coupon.expiryDate <= new Date()) {
      return res.status(400).json({
        message: "Coupon has expired",
      });
    }

    if (
      coupon.usageLimit !== null &&
      coupon.usedCount >= coupon.usageLimit
    ) {
      return res.status(400).json({
        message: "Coupon usage limit reached",
      });
    }

    if (amount < coupon.minOrderAmount) {
      return res.status(400).json({
        message: `Minimum order amount is ${coupon.minOrderAmount}`,
      });
    }

    let discount =
      coupon.discountType === "percentage"
        ? (amount * coupon.discountValue) / 100
        : coupon.discountValue;

    if (coupon.maxDiscount !== null) {
      discount = Math.min(discount, coupon.maxDiscount);
    }

    discount = Math.min(discount, amount);
    discount = Math.round(discount * 100) / 100;

    res.status(200).json({
      message: "Coupon applied successfully",
      couponCode: coupon.code,
      discount,
      finalAmount: Math.round((amount - discount) * 100) / 100,
    });
  } catch (error) {
    console.error("VALIDATE COUPON ERROR:", error);

    res.status(500).json({
      message: "Failed to validate coupon",
    });
  }
});

// UPDATE COUPON STATUS - ADMIN
// PATCH /api/coupons/:id
router.patch("/:id", protect, adminOnly, async (req, res) => {
  try {
    const { isActive } = req.body;

    if (typeof isActive !== "boolean") {
      return res.status(400).json({
        message: "isActive must be true or false",
      });
    }

    const coupon = await Coupon.findByIdAndUpdate(
      req.params.id,
      { isActive },
      { new: true, runValidators: true }
    );

    if (!coupon) {
      return res.status(404).json({
        message: "Coupon not found",
      });
    }

    res.status(200).json({
      message: "Coupon status updated successfully",
      coupon,
    });
  } catch (error) {
    console.error("UPDATE COUPON ERROR:", error);

    res.status(500).json({
      message: "Failed to update coupon",
    });
  }
});

module.exports = router;
