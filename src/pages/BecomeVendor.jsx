
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

const API = "https://bookverse-backend-hy7j.onrender.com/api";

function BecomeVendor() {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    shopName: "",
    phone: "",
    address: "",
    description: "",
  });

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [application, setApplication] = useState(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const token = localStorage.getItem("token");

  useEffect(() => {
    const fetchStatus = async () => {
      if (!token) {
        navigate("/login");
        return;
      }

      try {
        const response = await fetch(`${API}/vendors/status`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        const data = await response.json();

        if (!response.ok) {
          setError(data.message || "Unable to load application status.");
        } else {
          setApplication(data);
        }
      } catch (err) {
        console.error("VENDOR STATUS ERROR:", err);
        setError("Unable to connect to the server.");
      } finally {
        setLoading(false);
      }
    };

    fetchStatus();
  }, [navigate, token]);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    setMessage("");
    setError("");
    setSubmitting(true);

    try {
      const response = await fetch(`${API}/vendors/apply`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(formData),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.message || "Application submission failed.");
        return;
      }

      setApplication(data.application || data);
      setMessage("Your vendor application was submitted successfully!");
    } catch (err) {
      console.error("VENDOR APPLICATION ERROR:", err);
      setError("Unable to connect to the server.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="container py-5 text-center">
        <h4>Loading vendor information...</h4>
      </div>
    );
  }

  const status = application?.status;

  return (
    <div className="container py-5">
      <div className="row justify-content-center">
        <div className="col-lg-7">
          <div className="card shadow-sm">
            <div className="card-header bg-dark text-white text-center py-4">
              <h2 className="mb-1">Become a BookVerse Vendor</h2>
              <p className="mb-0">
                Start selling your books on BookVerse.
              </p>
            </div>

            <div className="card-body p-4">
              {message && (
                <div className="alert alert-success">{message}</div>
              )}

              {error && (
                <div className="alert alert-danger">{error}</div>
              )}

              {status === "approved" ? (
                <div className="text-center">
                  <h4 className="text-success">Your application is approved!</h4>
                  <p>You can now manage your books and orders.</p>
                  <Link to="/vendor/dashboard" className="btn btn-success">
                    Go to Vendor Dashboard
                  </Link>
                </div>
              ) : status === "pending" ? (
                <div className="text-center">
                  <h4 className="text-warning">Application Pending</h4>
                  <p>
                    Your application has been submitted and is waiting
                    for administrator approval.
                  </p>
                  <p>
                    <strong>Shop:</strong> {application.shopName}
                  </p>
                </div>
              ) : (
                <>
                  {status === "rejected" && (
                    <div className="alert alert-warning">
                      <strong>Previous application rejected.</strong>
                      <p className="mb-0">
                        {application.rejectionReason ||
                          "Please contact the administrator for details."}
                      </p>
                    </div>
                  )}

                  <p className="text-muted">
                    Fill in your shop information to apply for a vendor
                    account.
                  </p>

                  <form onSubmit={handleSubmit}>
                    <div className="mb-3">
                      <label className="form-label">Shop Name</label>
                      <input
                        type="text"
                        name="shopName"
                        className="form-control"
                        value={formData.shopName}
                        onChange={handleChange}
                        required
                        maxLength="100"
                      />
                    </div>

                    <div className="mb-3">
                      <label className="form-label">Phone Number</label>
                      <input
                        type="tel"
                        name="phone"
                        className="form-control"
                        value={formData.phone}
                        onChange={handleChange}
                        required
                      />
                    </div>

                    <div className="mb-3">
                      <label className="form-label">Shop Address</label>
                      <textarea
                        name="address"
                        className="form-control"
                        rows="2"
                        value={formData.address}
                        onChange={handleChange}
                        required
                      />
                    </div>

                    <div className="mb-3">
                      <label className="form-label">
                        Shop Description
                      </label>
                      <textarea
                        name="description"
                        className="form-control"
                        rows="4"
                        value={formData.description}
                        onChange={handleChange}
                        placeholder="Tell customers about your bookshop..."
                      />
                    </div>

                    <button
                      type="submit"
                      className="btn btn-primary w-100"
                      disabled={submitting}
                    >
                      {submitting
                        ? "Submitting..."
                        : status === "rejected"
                          ? "Submit Application Again"
                          : "Submit Vendor Application"}
                    </button>
                  </form>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default BecomeVendor;
