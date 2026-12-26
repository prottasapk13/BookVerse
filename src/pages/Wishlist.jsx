
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import "./Wishlist.css";

function Wishlist() {
  const [books, setBooks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const API = "https://bookverse-backend-hy7j.onrender.com/api/wishlist";

  useEffect(() => {
    const fetchWishlist = async () => {
      try {
        const token = localStorage.getItem("token");

        if (!token) {
          setError("Please login to view your wishlist.");
          setLoading(false);
          return;
        }

        const response = await fetch(API, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Failed to load wishlist");
        }

        setBooks(data.wishlist || []);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchWishlist();
  }, []);

  const removeBook = async (bookId) => {
    try {
      const token = localStorage.getItem("token");

      const response = await fetch(`${API}/${bookId}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to remove book");
      }

      setBooks((previousBooks) =>
        previousBooks.filter((book) => book._id !== bookId)
      );
    } catch (err) {
      alert(err.message);
    }
  };

  if (loading) {
    return (
      <div className="wishlist-page">
        <div className="container py-5 text-center">
          <h3>Loading wishlist...</h3>
        </div>
      </div>
    );
  }

  return (
    <div className="wishlist-page">
      <div className="container wishlist-container">

        <div className="wishlist-header">
          <span className="wishlist-eyebrow">YOUR PERSONAL COLLECTION</span>
          <h2>My Wishlist</h2>
          <p>All the books you love, gathered in one place.</p>
          <div className="wishlist-count">
            {books.length} {books.length === 1 ? "Book" : "Books"} Saved
          </div>
        </div>

        {error && (
          <div className="alert alert-danger">{error}</div>
        )}

        {!error && books.length === 0 && (
          <div className="wishlist-empty">
            <div className="empty-icon">♡</div>
            <h4>Your wishlist is waiting!</h4>
            <p>You haven't saved any books yet. Discover your next favourite read.</p>
            <Link to="/books" className="wishlist-explore-btn">
              Explore Books
            </Link>
          </div>
        )}

        <div className="row g-4 wishlist-grid">
          {books.map((book) => (
            <div className="col-md-4 col-sm-6" key={book._id}>
              <div className="wishlist-card">

                <div className="wishlist-image-wrapper">
                  <img
                    src={book.image || "https://picsum.photos/300/400"}
                    alt={book.title}
                    className="wishlist-image"
                  />
                  <span className="wishlist-heart">♥</span>
                </div>

                <div className="wishlist-card-body">
                  <h5>{book.title}</h5>

                  <p className="wishlist-author">
                    by {book.author || "Unknown Author"}
                  </p>

                  <div className="wishlist-price">
                    ৳{book.price ?? 0}
                  </div>

                  <button
                    className="wishlist-remove-btn"
                    onClick={() => removeBook(book._id)}
                  >
                    Remove from Wishlist
                  </button>
                </div>

              </div>
            </div>
          ))}
        </div>

      </div>
    </div>
  );
}

export default Wishlist;
