
const express = require("express");

const Review = require("../models/Review");
const Book = require("../models/Book");
const { protect } = require("../middleware/authMiddleware");

const router = express.Router();

// CREATE REVIEW
// POST /api/reviews/:bookId
router.post("/:bookId", protect, async (req, res) => {
  try {
    const { rating, comment } = req.body;

    if (!rating || !comment || !comment.trim()) {
      return res.status(400).json({
        message: "Rating and comment are required",
      });
    }

    if (
      !Number.isInteger(Number(rating)) ||
      Number(rating) < 1 ||
      Number(rating) > 5
    ) {
      return res.status(400).json({
        message: "Rating must be between 1 and 5",
      });
    }

    const book = await Book.findById(req.params.bookId);

    if (!book) {
      return res.status(404).json({
        message: "Book not found",
      });
    }

    const existingReview = await Review.findOne({
      book: req.params.bookId,
      user: req.user.id,
    });

    if (existingReview) {
      return res.status(400).json({
        message: "You have already reviewed this book",
      });
    }

    const review = await Review.create({
      book: req.params.bookId,
      user: req.user.id,
      rating: Number(rating),
      comment: comment.trim(),
    });

    res.status(201).json({
      message: "Review submitted successfully",
      review,
    });
  } catch (error) {
    console.error("CREATE REVIEW ERROR:", error);

    if (error.code === 11000) {
      return res.status(400).json({
        message: "You have already reviewed this book",
      });
    }

    res.status(500).json({
      message: "Failed to submit review",
    });
  }
});

// GET ALL REVIEWS
// GET /api/reviews
router.get("/", async (req, res) => {
  try {
    const reviews = await Review.find()
      .populate("user", "name")
      .populate("book", "title author image")
      .sort({ createdAt: -1 });

    res.status(200).json({
      count: reviews.length,
      reviews,
    });
  } catch (error) {
    console.error("GET ALL REVIEWS ERROR:", error);

    res.status(500).json({
      message: "Failed to fetch reviews",
    });
  }
});

// GET REVIEWS FOR A BOOK
// GET /api/reviews/:bookId
router.get("/:bookId", async (req, res) => {
  try {
    const reviews = await Review.find({
      book: req.params.bookId,
    })
      .populate("user", "name")
      .sort({ createdAt: -1 });

    res.status(200).json({
      count: reviews.length,
      reviews,
    });
  } catch (error) {
    console.error("GET REVIEWS ERROR:", error);

    res.status(500).json({
      message: "Failed to fetch reviews",
    });
  }
});

module.exports = router;
