
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import "./Login.css";

function Login() {
  const [formData, setFormData] = useState({
    email: "",
    password: "",
  });

  const [message, setMessage] = useState("");

  const navigate = useNavigate();

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      const response = await fetch(
        "https://bookverse-backend-hy7j.onrender.com/api/auth/login",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(formData),
        }
      );

      const data = await response.json();

      if (response.ok) {
        localStorage.setItem("token", data.token);

        localStorage.setItem(
          "user",
          JSON.stringify(data.user)
        );

        window.dispatchEvent(new Event("authChange"));

        setMessage("Login successful!");

        navigate("/");
      } else {
        setMessage(data.message || "Login failed");
      }
    } catch (error) {
      console.error("LOGIN ERROR:", error);
      setMessage("Unable to connect to server");
    }
  };

  return (
    <div className="login-page">
      <div className="login-container">

        <div className="login-heading">
          <h1>Welcome Back!</h1>
          <p>Sign in to continue your reading journey with BookVerse.</p>
        </div>

        {message && (
          <div className="login-error">
            {message}
          </div>
        )}

        <form onSubmit={handleSubmit} className="login-form">

          <div>
            <label>Email Address</label>
            <input
              type="email"
              name="email"
              placeholder="Enter your email"
              value={formData.email}
              onChange={handleChange}
              required
            />
          </div>

          <div>
            <label>Password</label>
            <input
              type="password"
              name="password"
              placeholder="Enter your password"
              value={formData.password}
              onChange={handleChange}
              required
            />
          </div>

          <div className="login-forgot">
            <Link to="/forgot-password">
              Forgot Password?
            </Link>
          </div>

          <button type="submit" className="login-button">
            Login to BookVerse
          </button>

        </form>

        <p className="login-register">
          Don't have an account?{" "}
          <Link to="/register">
            Create an Account
          </Link>
        </p>

      </div>
    </div>
  );
}

export default Login;
