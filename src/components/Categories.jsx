
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import "./Categories.css";

function Categories() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    fetch("https://bookverse-backend-hy7j.onrender.com/api/admin/public-categories")
      .then((response) => {
        if (!response.ok) {
          throw new Error("Failed to fetch categories");
        }
        return response.json();
      })
      .then((data) => setCategories(data))
      .catch((error) => {
        console.error("CATEGORY ERROR:", error);
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <section className="categories-section">
      <div className="container">
        <div className="categories-heading">
          <span className="categories-eyebrow">
            EXPLORE THE COLLECTION
          </span>

          <h2>
            Find your <span>kind of story.</span>
          </h2>

          <p>
            Every genre opens a different world. Find the one that speaks to you.
          </p>
        </div>

        {loading ? (
          <p className="categories-loading">
            Finding your shelves...
          </p>
        ) : categories.length === 0 ? (
          <p className="categories-loading">
            No categories available yet.
          </p>
        ) : (
          <div className="categories-simple-grid">
            {categories.map((category, index) => (
              <button
                type="button"
                className="category-simple-item"
                key={category}
                onClick={() =>
                  navigate(
                    `/books?category=${encodeURIComponent(category)}`
                  )
                }
              >
                <span className="category-simple-number">
                  {String(index + 1).padStart(2, "0")}
                </span>

                <span className="category-simple-name">
                  {category}
                </span>

                <span className="category-simple-arrow">↗</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

export default Categories;
