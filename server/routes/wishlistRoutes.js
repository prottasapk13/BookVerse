
const express = require("express");

const User = require("../models/User");
const Book = require("../models/Book");
const { protect } = require("../middleware/authMiddleware");

const router = express.Router();

// GET USER WISHLIST
// GET /api/wishlist
router.get("/", protect, async (req, res) => {
  try {
    const user = await User.findById(req.user.id)
      .populate("wishlist");

    res.status(200).json({
      wishlist: user.wishlist,
    });
  } catch (error) {
    console.error("GET WISHLIST ERROR:", error);

    res.status(500).json({
      message: "Failed to fetch wishlist",
    });
  }
});

// ADD BOOK TO WISHLIST
// POST /api/wishlist/:bookId
router.post("/:bookId", protect, async (req, res) => {
  try {
    const book = await Book.findById(req.params.bookId);

    if (!book) {
      return res.status(404).json({
        message: "Book not found",
      });
    }

    const user = await User.findById(req.user.id);

    if (user.wishlist.some(
      (id) => id.toString() === book._id.toString()
    )) {
      return res.status(400).json({
        message: "Book already exists in wishlist",
      });
    }

    user.wishlist.push(book._id);
    await user.save();

    res.status(200).json({
      message: "Book added to wishlist",
      wishlist: user.wishlist,
    });
  } catch (error) {
    console.error("ADD WISHLIST ERROR:", error);

    res.status(500).json({
      message: "Failed to add book to wishlist",
    });
  }
});

// REMOVE BOOK FROM WISHLIST
// DELETE /api/wishlist/:bookId
router.delete("/:bookId", protect, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);

    user.wishlist = user.wishlist.filter(
      (id) => id.toString() !== req.params.bookId
    );

    await user.save();

    res.status(200).json({
      message: "Book removed from wishlist",
      wishlist: user.wishlist,
    });
  } catch (error) {
    console.error("REMOVE WISHLIST ERROR:", error);

    res.status(500).json({
      message: "Failed to remove book from wishlist",
    });
  }
});

module.exports = router;
