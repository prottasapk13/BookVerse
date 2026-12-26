
import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useCart } from "../context/CartContext";
import "./Books.css";

const API = "https://bookverse-backend-hy7j.onrender.com/api";

function BookCard({ book, addToCart, addToWishlist, addingBookId }) {
  const [reviews, setReviews] = useState([]);
  const [rating, setRating] = useState("5");
  const [comment, setComment] = useState("");
  const [reviewMessage, setReviewMessage] = useState("");
  const [reviewLoading, setReviewLoading] = useState(false);

  const token = localStorage.getItem("token");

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
    <div className="col-lg-4 col-md-6 mb-4">
      <article className="book-card">
        <div className="book-cover-wrapper">
          <img
            src={book.image || "https://picsum.photos/300/400"}
            className="book-cover"
            alt={book.title || "Book"}
          />

          <span className="book-category">
            {book.category || "Other"}
          </span>
        </div>

        <div className="book-card-body">
          <div className="book-information">
            <h3 className="book-title">
              {book.title || "Untitled Book"}
            </h3>

            <p className="book-author">
              by {book.author || "Unknown Author"}
            </p>

            <p className="book-description">
              {book.description || "No description available."}
            </p>
          </div>

          <div className="book-price">
            ৳{book.price ?? 0}
          </div>

          <div className="book-actions">
            <button
              className="book-cart-button"
              onClick={() => addToCart(book)}
            >
              <span>＋</span> Add to Cart
            </button>

            <button
              className="book-wishlist-button"
              onClick={() => addToWishlist(book._id)}
              disabled={addingBookId === book._id}
            >
              {addingBookId === book._id
                ? "Adding..."
                : "♡ Add to Wishlist"}
            </button>
          </div>

          <div className="book-reviews">
            <div className="reviews-heading">
              <h4>Reader Reviews</h4>
              <span>{reviews.length} reviews</span>
            </div>

            {reviews.length === 0 ? (
              <p className="no-reviews">
                No reviews yet. Be the first to share your thoughts!
              </p>
            ) : (
              <div className="review-list">
                {reviews.map((review) => (
                  <div key={review._id} className="review-item">
                    <strong>
                      {review.user?.name || "Customer"}
                    </strong>

                    <div className="review-stars">
                      {"★".repeat(review.rating)}
                      {"☆".repeat(5 - review.rating)}
                    </div>

                    <p>{review.comment}</p>

                    <small>
                      {review.createdAt
                        ? new Date(review.createdAt).toLocaleDateString()
                        : ""}
                    </small>
                  </div>
                ))}
              </div>
            )}

            <form className="review-form" onSubmit={submitReview}>
              <h5>Write a Review</h5>

              <label>Your Rating</label>

              <select
                value={rating}
                onChange={(e) => setRating(e.target.value)}
              >
                <option value="5">5 - Excellent</option>
                <option value="4">4 - Very Good</option>
                <option value="3">3 - Good</option>
                <option value="2">2 - Fair</option>
                <option value="1">1 - Poor</option>
              </select>

              <label>Your Comment</label>

              <textarea
                rows="3"
                placeholder="Share your thoughts about this book..."
                value={comment}
                onChange={(e) => setComment(e.target.value)}
              />

              <button type="submit" disabled={reviewLoading}>
                {reviewLoading ? "Submitting..." : "Submit Review"}
              </button>

              {reviewMessage && (
                <p className="review-message">{reviewMessage}</p>
              )}
            </form>
          </div>
        </div>
      </article>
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

  useEffect(() => {
    setCategory(searchParams.get("category") || "All");
    setSearch(searchParams.get("search") || "");
  }, [searchParams]);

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
        setError("Unable to load books. Please try again later.");
        setLoading(false);
      });
  }, []);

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

  const categories = [
    "All",
    ...new Set(
      books.map((book) => book.category).filter(Boolean)
    ),
  ];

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
      <div className="books-loading">
        <div className="books-spinner"></div>
        <h3>Finding your next great read...</h3>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container py-5">
        <div className="alert alert-danger">{error}</div>
      </div>
    );
  }

  return (
    <section className="books-page">
      <div className="container">
        <div className="books-header">
          <span className="books-eyebrow">THE BOOKVERSE COLLECTION</span>

          <h1>Find Your Next <span>Favourite</span> Book</h1>

          <p>
            Explore stories, discover new ideas and find books
            that stay with you forever.
          </p>
        </div>

        {wishlistMessage && (
          <div className="wishlist-notice">
            {wishlistMessage}
          </div>
        )}

        <div className="books-filter">
          <div className="books-search">
            <span>⌕</span>
            <input
              type="text"
              placeholder="Search by title or author..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <select
            className="books-category-select"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            {categories.map((item) => (
              <option key={item} value={item}>
                {item === "All" ? "All Categories" : item}
              </option>
            ))}
          </select>
        </div>

        <div className="books-results">
          <span>
            {filteredBooks.length} books found
          </span>
          <span>Happy reading ♡</span>
        </div>

        <div className="row">
          {filteredBooks.length === 0 ? (
            <div className="col-12">
              <div className="books-empty">
                <span>📚</span>
                <h3>No books found</h3>
                <p>Try another search or choose a different category.</p>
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
    </section>
  );
}

export default Books;
