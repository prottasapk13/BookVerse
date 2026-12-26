
import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useCart } from "../context/CartContext";

const API = "https://bookverse-backend-hy7j.onrender.com/api";

// Individual book card with reviews
function BookCard({ book, addToCart, addToWishlist, addingBookId }) {
  const [reviews, setReviews] = useState([]);
  const [rating, setRating] = useState("5");
  const [comment, setComment] = useState("");
  const [reviewMessage, setReviewMessage] = useState("");
  const [reviewLoading, setReviewLoading] = useState(false);

  const token = localStorage.getItem("token");

  // Load reviews for this book
  const loadReviews = async () => {
    try {
      const response = await fetch(`${API}/reviews/${book._id}`);
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to load reviews");
      }

      setReviews(data.reviews || []);
    } catch (error) {
      console.error("REVIEW LOAD ERROR:", error);
    }
  };

  useEffect(() => {
    loadReviews();
  }, [book._id]);

  // Submit review
  const submitReview = async (e) => {
    e.preventDefault();

    if (!token) {
      setReviewMessage("Please login to submit a review.");
      return;
    }

    if (!comment.trim()) {
      setReviewMessage("Please write a comment.");
      return;
    }

    try {
      setReviewLoading(true);
      setReviewMessage("");

      const response = await fetch(`${API}/reviews/${book._id}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          rating: Number(rating),
          comment: comment.trim(),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to submit review");
      }

      setReviewMessage("Review submitted successfully!");
      setComment("");
      setRating("5");

      await loadReviews();
    } catch (error) {
      setReviewMessage(error.message);
    } finally {
      setReviewLoading(false);
    }
  };

  return (
    <div className="col-md-4 mb-4" key={book._id}>
      <div className="card h-100 shadow-sm">
        <img
          src={book.image || "https://picsum.photos/300/400"}
          className="card-img-top"
          alt={book.title || "Book"}
          style={{
            height: "350px",
            objectFit: "cover",
          }}
        />

        <div className="card-body d-flex flex-column">
          <h5 className="card-title">
            {book.title || "Untitled Book"}
          </h5>

          <p className="text-muted">
            by {book.author || "Unknown Author"}
          </p>

          <p className="card-text">
            {book.description || "No description available."}
          </p>

          <span className="badge bg-secondary mb-3 align-self-start">
            {book.category || "Other"}
          </span>

          <h5 className="text-primary mb-3">
            ৳{book.price ?? 0}
          </h5>

          <button
            className="btn btn-primary mb-2"
            onClick={() => addToCart(book)}
          >
            Add to Cart
          </button>

          <button
            className="btn btn-outline-danger mb-3"
            onClick={() => addToWishlist(book._id)}
            disabled={addingBookId === book._id}
          >
            {addingBookId === book._id
              ? "Adding..."
              : "Add to Wishlist"}
          </button>

          <hr />

          {/* Reviews section */}
          <h5 className="mb-3">Customer Reviews</h5>

          {reviews.length === 0 ? (
            <p className="text-muted">
              No reviews yet. Be the first to review this book!
            </p>
          ) : (
            <div className="mb-3">
              {reviews.map((review) => (
                <div
                  key={review._id}
                  className="border rounded p-2 mb-2"
                >
                  <strong>
                    {review.user?.name || "Customer"}
                  </strong>

                  <div className="text-warning">
                    {"★".repeat(review.rating)}
                    {"☆".repeat(5 - review.rating)}
                  </div>

                  <p className="mb-1">{review.comment}</p>

                  <small className="text-muted">
                    {review.createdAt
                      ? new Date(review.createdAt).toLocaleDateString()
                      : ""}
                  </small>
                </div>
              ))}
            </div>
          )}

          {/* Write a review form */}
          <h6 className="mt-2">Write a Review</h6>

          <form onSubmit={submitReview}>
            <label className="form-label">
              Your Rating
            </label>

            <select
              className="form-select mb-2"
              value={rating}
              onChange={(e) => setRating(e.target.value)}
            >
              <option value="5">5 - Excellent</option>
              <option value="4">4 - Very Good</option>
              <option value="3">3 - Good</option>
              <option value="2">2 - Fair</option>
              <option value="1">1 - Poor</option>
            </select>

            <label className="form-label">
              Your Comment
            </label>

            <textarea
              className="form-control mb-2"
              rows="3"
              placeholder="Write your review..."
              value={comment}
              onChange={(e) => setComment(e.target.value)}
            />

            <button
              type="submit"
              className="btn btn-success w-100"
              disabled={reviewLoading}
            >
              {reviewLoading ? "Submitting..." : "Submit Review"}
            </button>
          </form>

          {reviewMessage && (
            <div className="alert alert-info mt-2 mb-0">
              {reviewMessage}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function Books() {
  const [books, setBooks] = useState([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [wishlistMessage, setWishlistMessage] = useState("");
  const [addingBookId, setAddingBookId] = useState(null);

  const [searchParams] = useSearchParams();
  const { addToCart } = useCart();

  // Read category from URL
  useEffect(() => {
    const urlCategory = searchParams.get("category");

    if (urlCategory) {
      setCategory(urlCategory);
    } else {
      setCategory("All");
    }
  }, [searchParams]);

  // Load books
  useEffect(() => {
    fetch(`${API}/books`)
      .then((response) => {
        if (!response.ok) {
          throw new Error("Failed to load books");
        }

        return response.json();
      })
      .then((data) => {
        setBooks(data);
        setLoading(false);
      })
      .catch((err) => {
        console.error("BOOK ERROR:", err);
        setError("Unable to load books");
        setLoading(false);
      });
  }, []);

  // Add book to wishlist
  const addToWishlist = async (bookId) => {
    const token = localStorage.getItem("token");

    if (!token) {
      setWishlistMessage("Please login to add books to your wishlist.");
      return;
    }

    try {
      setAddingBookId(bookId);
      setWishlistMessage("");

      const response = await fetch(`${API}/wishlist/${bookId}`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to add book");
      }

      setWishlistMessage("Book added to your wishlist!");
    } catch (err) {
      setWishlistMessage(err.message);
    } finally {
      setAddingBookId(null);
    }
  };

  // Create category list
  const categories = [
    "All",
    ...new Set(
      books
        .map((book) => book.category)
        .filter(Boolean)
    ),
  ];

  // Filter books
  const filteredBooks = books.filter((book) => {
    const title = String(book.title || "").toLowerCase();
    const author = String(book.author || "").toLowerCase();
    const bookCategory = String(book.category || "");
    const searchValue = search.toLowerCase();

    const matchesSearch =
      title.includes(searchValue) ||
      author.includes(searchValue);

    const matchesCategory =
      category === "All" ||
      bookCategory.toLowerCase() === category.toLowerCase();

    return matchesSearch && matchesCategory;
  });

  if (loading) {
    return (
      <div className="container py-5 text-center">
        <h3>Loading books...</h3>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container py-5">
        <div className="alert alert-danger">
          {error}
        </div>
      </div>
    );
  }

  return (
    <div className="container py-5">
      <h1 className="text-center mb-5">
        All Books
      </h1>

      {wishlistMessage && (
        <div className="alert alert-info">
          {wishlistMessage}
        </div>
      )}

      {/* Search and Category */}
      <div className="row justify-content-center mb-5">
        <div className="col-md-6 mb-3">
          <input
            type="text"
            className="form-control form-control-lg"
            placeholder="Search by title or author..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="col-md-3 mb-3">
          <select
            className="form-select form-select-lg"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            {categories.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Books */}
      <div className="row">
        {filteredBooks.length === 0 ? (
          <div className="col-12 text-center">
            <div className="alert alert-info">
              No books found.
            </div>
          </div>
        ) : (
          filteredBooks.map((book) => (
            <BookCard
              key={book._id}
              book={book}
              addToCart={addToCart}
              addToWishlist={addToWishlist}
              addingBookId={addingBookId}
            />
          ))
        )}
      </div>
    </div>
  );
}

export default Books;
