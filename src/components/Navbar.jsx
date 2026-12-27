
import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useCart } from "../context/CartContext";
import "./Navbar.css";

function Navbar() {
  const [user, setUser] = useState(null);
  const { cartCount } = useCart();
  const navigate = useNavigate();

  useEffect(() => {
    const loadUser = () => {
      const savedUser = localStorage.getItem("user");

      if (savedUser) {
        try {
          setUser(JSON.parse(savedUser));
        } catch {
          setUser(null);
        }
      } else {
        setUser(null);
      }
    };

    loadUser();

    window.addEventListener("authChange", loadUser);
    window.addEventListener("storage", loadUser);

    return () => {
      window.removeEventListener("authChange", loadUser);
      window.removeEventListener("storage", loadUser);
    };
  }, []);

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");

    setUser(null);
    window.dispatchEvent(new Event("authChange"));
    navigate("/login");
  };

  return (
    <nav className="bookverse-navbar">
      <div className="container navbar-inner">

        <Link className="navbar-logo" to="/">
          <span className="logo-icon">❧</span>
          <span className="logo-book">Book</span>
          <span className="logo-verse">Verse</span>
          <span className="logo-dot">.</span>
        </Link>

        <div className="navbar-links">
          <Link className="nav-link-custom" to="/">
            Home
          </Link>

          <Link className="nav-link-custom" to="/books">
            Books
          </Link>

          <Link className="nav-link-custom" to="/reviews">
            Reviews
          </Link>

          <Link className="nav-link-custom" to="/cart">
            Cart
            {cartCount > 0 && (
              <span className="nav-count">{cartCount}</span>
            )}
          </Link>

          {user ? (
            <>
              <Link className="nav-link-custom" to="/wishlist">
                Wishlist
              </Link>

              <Link className="nav-link-custom" to="/profile">
                Profile
              </Link>

              {user.role === "customer" && (
                <Link className="nav-link-custom nav-role-link" to="/become-vendor">
                  Become a Vendor
                </Link>
              )}

              {user.role === "vendor" && (
                <Link className="nav-link-custom nav-role-link" to="/vendor/dashboard">
                  Vendor Dashboard
                </Link>
              )}

              {user.role === "admin" && (
                <Link className="nav-link-custom nav-role-link" to="/admin">
                  Admin
                </Link>
              )}

              <span className="navbar-greeting">
                Hi, {user.name}
              </span>

              <button
                className="nav-login-button"
                onClick={handleLogout}
              >
                Logout
              </button>
            </>
          ) : (
            <>
              <Link className="nav-link-custom" to="/register">
                Register
              </Link>

              <Link className="nav-login-button" to="/login">
                Login
              </Link>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}

export default Navbar;
