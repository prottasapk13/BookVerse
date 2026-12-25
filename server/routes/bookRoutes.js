
const express = require("express");
const Book = require("../models/Book");
const {
  protect,
  adminOnly,
  vendorOnly,
} = require("../middleware/authMiddleware");

const router = express.Router();

// Admins or approved vendors can manage books
const bookManagerOnly = async (req, res, next) => {
  if (req.user.role === "admin") {
    return next();
  }

  return vendorOnly(req, res, next);
};

// =====================================================
// GET ALL BOOKS
// Public
// =====================================================

router.get("/", async (req, res) => {
  try {
    const books = await Book.find().sort({ createdAt: -1 });

    res.status(200).json(books);
  } catch (error) {
    console.error("GET BOOKS ERROR:", error);
    res.status(500).json({
      message: "Failed to fetch books",
      error: error.message,
    });
  }
});

// =====================================================
// GET ONE BOOK
// Public
// =====================================================

router.get("/:id", async (req, res) => {
  try {
    const book = await Book.findById(req.params.id);

    if (!book) {
      return res.status(404).json({
        message: "Book not found",
      });
    }

    res.status(200).json(book);
  } catch (error) {
    console.error("GET BOOK ERROR:", error);
    res.status(500).json({
      message: "Failed to fetch book",
      error: error.message,
    });
  }
});

// =====================================================
// ADD BOOK
// Admin and approved vendors
// =====================================================

router.post("/", protect, bookManagerOnly, async (req, res) => {
  try {
    const {
      title,
      author,
      description,
      price,
      category,
      image,
      stock,
    } = req.body;

    if (
      !title?.trim() ||
      !author?.trim() ||
      price === undefined ||
      !category?.trim()
    ) {
      return res.status(400).json({
        message: "Please provide all required book information",
      });
    }

    const book = await Book.create({
      title,
      author,
      description,
      price,
      category,
      image,
      stock,
      vendorId:
        req.user.role === "admin" ? null : req.vendor._id,
    });

    res.status(201).json({
      message: "Book added successfully",
      book,
    });
  } catch (error) {
    console.error("ADD BOOK ERROR:", error);
    res.status(500).json({
      message: "Failed to add book",
      error: error.message,
    });
  }
});

// =====================================================
// UPDATE BOOK
// Admin: any book
// Vendor: own books only
// =====================================================

router.put("/:id", protect, bookManagerOnly, async (req, res) => {
  try {
    const book = await Book.findById(req.params.id);

    if (!book) {
      return res.status(404).json({
        message: "Book not found",
      });
    }

    // Vendors can update only their own books
    if (
      req.user.role !== "admin" &&
      (!book.vendorId ||
        book.vendorId.toString() !== req.vendor._id.toString())
    ) {
      return res.status(403).json({
        message: "You can only update your own books",
      });
    }

    const {
      title,
      author,
      description,
      price,
      category,
      image,
      stock,
    } = req.body;

    if (
      !title?.trim() ||
      !author?.trim() ||
      price === undefined ||
      !category?.trim()
    ) {
      return res.status(400).json({
        message: "Please provide all required book information",
      });
    }

    book.title = title;
    book.author = author;
    book.description = description || "";
    book.price = price;
    book.category = category;
    book.image = image || "";
    book.stock = stock;

    await book.save();

    res.status(200).json({
      message: "Book updated successfully",
      book,
    });
  } catch (error) {
    console.error("UPDATE BOOK ERROR:", error);
    res.status(500).json({
      message: "Failed to update book",
      error: error.message,
    });
  }
});

// =====================================================
// DELETE BOOK
// Admin: any book
// Vendor: own books only
// =====================================================

router.delete("/:id", protect, bookManagerOnly, async (req, res) => {
  try {
    const book = await Book.findById(req.params.id);

    if (!book) {
      return res.status(404).json({
        message: "Book not found",
      });
    }

    if (
      req.user.role !== "admin" &&
      (!book.vendorId ||
        book.vendorId.toString() !== req.vendor._id.toString())
    ) {
      return res.status(403).json({
        message: "You can only delete your own books",
      });
    }

    await book.deleteOne();

    res.status(200).json({
      message: "Book deleted successfully",
    });
  } catch (error) {
    console.error("DELETE BOOK ERROR:", error);
    res.status(500).json({
      message: "Failed to delete book",
      error: error.message,
    });
  }
});

module.exports = router;
