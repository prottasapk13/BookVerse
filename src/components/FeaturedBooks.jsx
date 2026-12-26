
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import "./FeaturedBooks.css";

const API = "https://bookverse-backend-hy7j.onrender.com/api";

function FeaturedBooks() {
  const [books, setBooks] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchBooks = async () => {
      try {
        const response = await fetch(`${API}/books`);

        if (!response.ok) {
          throw new Error("Failed to load books");
        }

        const data = await response.json();
        setBooks(data.slice(0, 3));
      } catch (error) {
        console.error("FEATURED BOOKS ERROR:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchBooks();
  }, []);

  return (
    <section className="reading-edit">
      <div className="container">
        <div className="reading-edit-heading">
          <div>
            <span className="reading-edit-label">
              THE BOOKVERSE SELECTION
            </span>

            <h2>
              The reading <em>edit.</em>
            </h2>

            <p>
              A few stories worth making room for.
            </p>
          </div>

          <Link to="/books" className="reading-edit-all">
            Explore all books <span>↗</span>
          </Link>
        </div>

        {loading ? (
          <p className="reading-edit-message">
            Finding something good to read...
          </p>
        ) : books.length === 0 ? (
          <p className="reading-edit-message">
            No books available right now.
          </p>
        ) : (
          <div className="reading-edit-grid">
            {books.map((book, index) => (
              <article
                className={`reading-book reading-book-${index + 1}`}
                key={book._id}
              >
                <Link
                  to={`/books?search=${encodeURIComponent(book.title || "")}`}
                  className="reading-book-image"
                  aria-label={`Explore ${book.title || "this book"}`}
                >
                  {book.image ? (
                    <img
                      src={book.image}
                      alt={book.title || "Book cover"}
                    />
                  ) : (
                    <div className="reading-book-placeholder">
                      <span>BOOKVERSE</span>
                      <strong>{book.title || "A good story"}</strong>
                      <small>{book.author || "A new discovery"}</small>
                    </div>
                  )}

                  <span className="reading-book-number">
                    0{index + 1}
                  </span>
                </Link>

                <div className="reading-book-info">
                  <span className="reading-book-category">
                    {book.category || "DISCOVER"}
                  </span>

                  <h3>{book.title || "Untitled Book"}</h3>

                  <p>
                    by {book.author || "Unknown Author"}
                  </p>

                  <div className="reading-book-bottom">
                    <strong>৳{book.price ?? 0}</strong>

                    <Link
                      to={`/books?search=${encodeURIComponent(book.title || "")}`}
                    >
                      Discover <span>↗</span>
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

export default FeaturedBooks;
