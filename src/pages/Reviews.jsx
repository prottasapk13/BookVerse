
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import "./Reviews.css";

const API = "https://bookverse-backend-hy7j.onrender.com/api";

function Reviews() {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchReviews = async () => {
      try {
        const response = await fetch(`${API}/reviews`);

        if (!response.ok) {
          throw new Error("Unable to load reviews.");
        }

        const data = await response.json();
        setReviews(data.reviews || []);
      } catch (err) {
        console.error("REVIEWS PAGE ERROR:", err);
        setError("Unable to load customer reviews. Please try again later.");
      } finally {
        setLoading(false);
      }
    };

    fetchReviews();
  }, []);

  const averageRating =
    reviews.length > 0
      ? (
          reviews.reduce((total, review) => total + review.rating, 0) /
          reviews.length
        ).toFixed(1)
      : "0.0";

  if (loading) {
    return (
      <div className="reviews-loading">
        <div className="reviews-spinner"></div>
        <h3>Gathering reader thoughts...</h3>
      </div>
    );
  }

  return (
    <section className="reviews-page">
      <div className="container">

        <div className="reviews-hero">
          <span className="reviews-eyebrow">WORDS FROM OUR READERS</span>

          <h1>Every Book Has a <span>Story</span></h1>

          <p>
            Discover what fellow readers think about the books
            they've explored through BookVerse.
          </p>

          <Link to="/books" className="reviews-explore-button">
            Explore Books →
          </Link>
        </div>

        {!error && (
          <div className="reviews-summary">
            <div className="summary-item">
              <strong>{reviews.length}</strong>
              <span>Reader Reviews</span>
            </div>

            <div className="summary-divider"></div>

            <div className="summary-item">
              <strong>{averageRating} <span className="summary-star">★</span></strong>
              <span>Average Rating</span>
            </div>
          </div>
        )}

        {error ? (
          <div className="reviews-error">{error}</div>
        ) : reviews.length === 0 ? (
          <div className="reviews-empty">
            <span>♡</span>
            <h3>No reviews yet</h3>
            <p>Be the first reader to share your thoughts!</p>
            <Link to="/books">Browse Books</Link>
          </div>
        ) : (
          <>
            <div className="reviews-section-heading">
              <span>THE READING COMMUNITY</span>
              <h2>What Readers Are Saying</h2>
            </div>

            <div className="row">
              {reviews.map((review) => (
                <div className="col-lg-4 col-md-6 mb-4" key={review._id}>
                  <article className="customer-review-card">

                    <div className="customer-review-top">
                      <div className="review-avatar">
                        {(review.user?.name || "R").charAt(0).toUpperCase()}
                      </div>

                      <div>
                        <h4>{review.user?.name || "Reader"}</h4>
                        <span>BookVerse Reader</span>
                      </div>
                    </div>

                    <div className="customer-review-stars">
                      {"★".repeat(review.rating)}
                      {"☆".repeat(5 - review.rating)}
                    </div>

                    <p className="customer-review-comment">
                      “{review.comment}”
                    </p>

                    <div className="review-book-info">
                      {review.book?.image && (
                        <img
                          src={review.book.image}
                          alt={review.book.title}
                        />
                      )}

                      <div>
                        <span>REVIEWED BOOK</span>
                        <strong>
                          {review.book?.title || "Book no longer available"}
                        </strong>
                        {review.book?.author && (
                          <small>by {review.book.author}</small>
                        )}
                      </div>
                    </div>

                    <small className="customer-review-date">
                      {review.createdAt
                        ? new Date(review.createdAt).toLocaleDateString()
                        : ""}
                    </small>

                  </article>
                </div>
              ))}
            </div>
          </>
        )}

      </div>
    </section>
  );
}

export default Reviews;
