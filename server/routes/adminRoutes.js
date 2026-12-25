
const express = require("express");
const router = express.Router();

const User = require("../models/User");
const { protect, adminOnly } = require("../middleware/authMiddleware");

// =====================================================
// PUBLIC CATEGORIES
// =====================================================

router.get("/public-categories", (req, res) => {
  res.json([
    "Fiction",
    "Non-Fiction",
    "Science",
    "History",
    "Biography",
  ]);
});

// =====================================================
// GET ALL USERS (ADMIN ONLY)
// =====================================================

router.get("/users", protect, adminOnly, async (req, res) => {
  try {
    const users = await User.find().select("-password");

    res.status(200).json(users);
  } catch (error) {
    console.error("GET USERS ERROR:", error);

    res.status(500).json({
      message: "Failed to fetch users",
    });
  }
});

module.exports = router;
