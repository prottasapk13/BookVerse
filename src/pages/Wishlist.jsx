
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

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
      <div className="container py-5 text-center">
        <h3>Loading wishlist...</h3>
      </div>
    );
  }

  return (
    <div className="container py-5">
      <h2 className="text-center mb-4">❤️ My Wishlist</h2>

      {error && (
        <div className="alert alert-danger">{error}</div>
      )}

      {!error && books.length === 0 && (
        <div className="text-center py-5">
          <h5>Your wishlist is empty.</h5>
          <Link to="/books" className="btn btn-primary mt-3">
            Explore Books
          </Link>
        </div>
      )}

      <div className="row">
        {books.map((book) => (
          <div className="col-md-4 mb-4" key={book._id}>
            <div className="card h-100 shadow-sm">
              <img
                src={book.image || "https://picsum.photos/300/400"}
                className="card-img-top"
                alt={book.title}
                style={{ height: "300px", objectFit: "cover" }}
              />

              <div className="card-body d-flex flex-column">
                <h5>{book.title}</h5>
                <p className="text-muted">
                  by {book.author || "Unknown Author"}
                </p>
                <h5 className="text-primary mb-3">
                  ৳{book.price ?? 0}
                </h5>

                <button
                  className="btn btn-outline-danger mt-auto"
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
  );
}

export default Wishlist;
