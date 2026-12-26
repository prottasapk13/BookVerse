
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import "./Profile.css";

function Profile() {
  const navigate = useNavigate();

  const [user, setUser] = useState(() => {
    const savedUser = localStorage.getItem("user");

    try {
      return savedUser ? JSON.parse(savedUser) : null;
    } catch {
      return null;
    }
  });

  const [editing, setEditing] = useState(false);

  const [formData, setFormData] = useState({
    name: user?.name || "",
    email: user?.email || "",
  });

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleUpdate = async (e) => {
    e.preventDefault();

    const token = localStorage.getItem("token");

    if (!token) {
      navigate("/login");
      return;
    }

    try {
      setSaving(true);
      setMessage("");
      setError("");

      const response = await fetch(
        "https://bookverse-backend-hy7j.onrender.com/api/auth/profile",
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            name: formData.name,
            email: formData.email,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        setError(data.message || "Failed to update profile");
        return;
      }

      if (data.token) {
        localStorage.setItem("token", data.token);
      }

      localStorage.setItem("user", JSON.stringify(data.user));

      setUser(data.user);

      setFormData({
        name: data.user.name,
        email: data.user.email,
      });

      window.dispatchEvent(new Event("authChange"));

      setEditing(false);
      setMessage("Your profile has been updated successfully!");
    } catch (error) {
      console.error("PROFILE UPDATE ERROR:", error);
      setError("Unable to connect to the server.");
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");

    setUser(null);
    window.dispatchEvent(new Event("authChange"));
    navigate("/login");
  };

  if (!user) {
    return (
      <section className="profile-page">
        <div className="container">
          <div className="profile-login-card">
            <div className="profile-avatar">♙</div>
            <h2>Welcome to BookVerse</h2>
            <p>Please login to view and manage your profile.</p>
            <Link to="/login" className="profile-primary-button">
              Login to Continue →
            </Link>
          </div>
        </div>
      </section>
    );
  }

  const roleName =
    user.role === "admin"
      ? "Administrator"
      : user.role === "vendor"
      ? "Vendor"
      : "Customer";

  return (
    <section className="profile-page">
      <div className="container">
        <div className="profile-heading">
          <span>YOUR BOOKVERSE ACCOUNT</span>
          <h1>My <strong>Profile</strong></h1>
          <p>Manage your personal information and explore your account.</p>
        </div>

        <div className="profile-card">
          <div className="profile-card-header">
            <div className="profile-avatar">
              ♙
            </div>

            <div className="profile-header-info">
              <span>WELCOME BACK</span>
              <h2>{user.name}</h2>
              <p>{user.email}</p>
            </div>

            <div className="profile-role">
              {roleName}
            </div>
          </div>

          <div className="profile-card-body">
            {message && (
              <div className="profile-message success">
                {message}
              </div>
            )}

            {error && (
              <div className="profile-message error">
                {error}
              </div>
            )}

            {editing ? (
              <form onSubmit={handleUpdate}>
                <div className="profile-section-title">
                  <h3>Edit Your Information</h3>
                  <p>Update your personal details below.</p>
                </div>

                <div className="profile-form-group">
                  <label htmlFor="profile-name">Full Name</label>
                  <input
                    id="profile-name"
                    type="text"
                    name="name"
                    value={formData.name}
                    onChange={handleChange}
                    placeholder="Enter your full name"
                    required
                  />
                </div>

                <div className="profile-form-group">
                  <label htmlFor="profile-email">Email Address</label>
                  <input
                    id="profile-email"
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    placeholder="Enter your email"
                    required
                  />
                </div>

                <div className="profile-actions">
                  <button
                    type="submit"
                    className="profile-save-button"
                    disabled={saving}
                  >
                    {saving ? "Saving..." : "✓ Save Changes"}
                  </button>

                  <button
                    type="button"
                    className="profile-cancel-button"
                    onClick={() => {
                      setEditing(false);
                      setFormData({
                        name: user.name,
                        email: user.email,
                      });
                      setMessage("");
                      setError("");
                    }}
                  >
                    Cancel
                  </button>
                </div>
              </form>
            ) : (
              <>
                <div className="profile-section-title">
                  <h3>Personal Information</h3>
                  <p>Your account details at a glance.</p>
                </div>

                <div className="profile-details">
                  <div className="profile-detail-item">
                    <span className="detail-icon">♙</span>
                    <div>
                      <label>Full Name</label>
                      <p>{user.name}</p>
                    </div>
                  </div>

                  <div className="profile-detail-item">
                    <span className="detail-icon">✉</span>
                    <div>
                      <label>Email Address</label>
                      <p>{user.email}</p>
                    </div>
                  </div>

                  <div className="profile-detail-item">
                    <span className="detail-icon">✦</span>
                    <div>
                      <label>Account Type</label>
                      <p>{roleName}</p>
                    </div>
                  </div>
                </div>

                <div className="profile-actions">
                  <button
                    className="profile-edit-button"
                    onClick={() => {
                      setEditing(true);
                      setMessage("");
                      setError("");
                    }}
                  >
                    ✎ Edit Profile
                  </button>

                  <Link to="/orders" className="profile-orders-button">
                    My Orders →
                  </Link>

                  <Link to="/books" className="profile-browse-button">
                    Browse Books →
                  </Link>

                  {user.role === "admin" && (
                    <Link to="/admin" className="profile-admin-button">
                      Admin Dashboard →
                    </Link>
                  )}

                  {user.role === "vendor" && (
                    <Link
                      to="/vendor/dashboard"
                      className="profile-admin-button"
                    >
                      Vendor Dashboard →
                    </Link>
                  )}

                  <button
                    className="profile-logout-button"
                    onClick={handleLogout}
                  >
                    Logout
                  </button>
                </div>
              </>
            )}
          </div>
        </div>

        <p className="profile-footer-note">
          Made for readers, with love. ♡ BookVerse
        </p>
      </div>
    </section>
  );
}

export default Profile;
