
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import "./VendorDashboard.css";

const API = "https://bookverse-backend-hy7j.onrender.com/api";

const emptyBook = {
  title: "",
  author: "",
  description: "",
  price: "",
  category: "",
  image: "",
  stock: "",
};

function VendorDashboard() {
  const navigate = useNavigate();

  const [summary, setSummary] = useState(null);
  const [orders, setOrders] = useState([]);
  const [books, setBooks] = useState([]);
  const [vendor, setVendor] = useState(null);

  const [formData, setFormData] = useState(emptyBook);
  const [editingId, setEditingId] = useState(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const token = localStorage.getItem("token");

  const headers = {
    Authorization: `Bearer ${token}`,
  };

  const loadDashboard = async () => {
    try {
      setError("");

      const responses = await Promise.all([
        fetch(`${API}/orders/vendor/summary`, { headers }),
        fetch(`${API}/orders/vendor/my-orders`, { headers }),
        fetch(`${API}/vendors/status`, { headers }),
        fetch(`${API}/books`),
      ]);

      const data = await Promise.all(
        responses.map(async (response) => {
          const result = await response.json();

          if (!response.ok) {
            throw new Error(
              result.message || "Failed to load dashboard"
            );
          }

          return result;
        })
      );

      setSummary(data[0]);
      setOrders(data[1]);
      setVendor(data[2]);

      const vendorId = data[2]._id;

      setBooks(
        data[3].filter((book) => {
          const bookVendorId =
            typeof book.vendorId === "object"
              ? book.vendorId?._id
              : book.vendorId;

          return bookVendorId === vendorId;
        })
      );
    } catch (err) {
      console.error("VENDOR DASHBOARD ERROR:", err);
      setError(err.message || "Unable to load vendor dashboard.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!token) {
      navigate("/login");
      return;
    }

    const user = JSON.parse(localStorage.getItem("user") || "null");

    if (user?.role !== "vendor") {
      navigate("/become-vendor");
      return;
    }

    loadDashboard();
  }, [navigate]);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleBookSubmit = async (e) => {
    e.preventDefault();

    setSaving(true);
    setError("");
    setMessage("");

    try {
      const response = await fetch(
        editingId
          ? `${API}/books/${editingId}`
          : `${API}/books`,
        {
          method: editingId ? "PUT" : "POST",
          headers: {
            ...headers,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            ...formData,
            price: Number(formData.price),
            stock: Number(formData.stock),
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Book operation failed");
      }

      setMessage(
        editingId
          ? "Book updated successfully!"
          : "Book added successfully!"
      );

      setFormData(emptyBook);
      setEditingId(null);

      await loadDashboard();
    } catch (err) {
      setError(err.message || "Unable to save book.");
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (book) => {
    setEditingId(book._id);

    setFormData({
      title: book.title || "",
      author: book.author || "",
      description: book.description || "",
      price: book.price ?? "",
      category: book.category || "",
      image: book.image || "",
      stock: book.stock ?? "",
    });

    setMessage("");
    setError("");

    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleDelete = async (bookId) => {
    if (!window.confirm("Are you sure you want to delete this book?")) {
      return;
    }

    try {
      setError("");
      setMessage("");

      const response = await fetch(`${API}/books/${bookId}`, {
        method: "DELETE",
        headers,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to delete book");
      }

      setMessage("Book deleted successfully!");
      await loadDashboard();
    } catch (err) {
      setError(err.message || "Unable to delete book.");
    }
  };

  const handleStatusUpdate = async (orderId, itemId, status) => {
    try {
      setError("");
      setMessage("");

      const response = await fetch(
        `${API}/orders/vendor/${orderId}/items/${itemId}`,
        {
          method: "PUT",
          headers: {
            ...headers,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ status }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to update status");
      }

      setMessage("Order item status updated successfully!");
      await loadDashboard();
    } catch (err) {
      setError(err.message || "Unable to update order status.");
    }
  };

  const cancelEditing = () => {
    setEditingId(null);
    setFormData(emptyBook);
  };

  if (loading) {
    return (
      <div className="container py-5 text-center">
        <h4>Loading vendor dashboard...</h4>
      </div>
    );
  }

  if (error && !summary) {
    return (
      <div className="vendor-dashboard container py-5">
        <div className="alert alert-danger">{error}</div>
        <button className="btn btn-primary" onClick={loadDashboard}>
          Try Again
        </button>
      </div>
    );
  }

  return (
  <div className="vendor-dashboard container py-5">
      <div className="vendor-header d-flex justify-content-between align-items-center flex-wrap">
        <div>
          <h2>Vendor Dashboard</h2>
          <p className="text-muted mb-0">
            Welcome, {vendor?.shopName}
          </p>
        </div>

        <Link to="/books" className="btn btn-outline-primary">
          Browse BookVerse
        </Link>
      </div>

      {message && (
        <div className="alert alert-success">{message}</div>
      )}

      {error && (
        <div className="alert alert-danger">{error}</div>
      )}

      {/* Earnings Summary */}
      <h4 className="mb-3">Sales Overview</h4>

      <div className="row g-3 mb-5">
        <div className="col-md-3">
          <div className="card shadow-sm h-100">
            <div className="card-body">
              <p className="text-muted">Gross Sales</p>
              <h4>৳{summary?.grossSales?.toFixed(2) ?? "0.00"}</h4>
            </div>
          </div>
        </div>

        <div className="col-md-3">
          <div className="card shadow-sm h-100">
            <div className="card-body">
              <p className="text-muted">Books Sold</p>
              <h4>{summary?.totalBooksSold ?? 0}</h4>
            </div>
          </div>
        </div>

        <div className="col-md-3">
          <div className="card shadow-sm h-100">
            <div className="card-body">
              <p className="text-muted">Platform Commission</p>
              <h4>
                ৳{summary?.platformCommission?.toFixed(2) ?? "0.00"}
              </h4>
              <small className="text-muted">
                {summary?.commissionRate ?? 10}% commission
              </small>
            </div>
          </div>
        </div>

        <div className="col-md-3">
          <div className="card shadow-sm h-100 border-success">
            <div className="card-body">
              <p className="text-muted">Your Earnings</p>
              <h4 className="text-success">
                ৳{summary?.vendorEarnings?.toFixed(2) ?? "0.00"}
              </h4>
            </div>
          </div>
        </div>
      </div>

      {/* Add or Edit Book */}
      <div className="card shadow-sm mb-5">
        <div className="card-header bg-dark text-white">
          <h4 className="mb-0">
            {editingId ? "Edit Book" : "Add a New Book"}
          </h4>
        </div>

        <div className="card-body">
          <form onSubmit={handleBookSubmit}>
            <div className="row g-3">
              <div className="col-md-6">
                <label className="form-label">Book Title</label>
                <input
                  className="form-control"
                  name="title"
                  value={formData.title}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="col-md-6">
                <label className="form-label">Author</label>
                <input
                  className="form-control"
                  name="author"
                  value={formData.author}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="col-md-4">
                <label className="form-label">Price (BDT)</label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  className="form-control"
                  name="price"
                  value={formData.price}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="col-md-4">
                <label className="form-label">Category</label>
                <input
                  className="form-control"
                  name="category"
                  value={formData.category}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="col-md-4">
                <label className="form-label">Stock</label>
                <input
                  type="number"
                  min="0"
                  className="form-control"
                  name="stock"
                  value={formData.stock}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="col-12">
                <label className="form-label">Image URL</label>
                <input
                  type="url"
                  className="form-control"
                  name="image"
                  value={formData.image}
                  onChange={handleChange}
                />
              </div>

              <div className="col-12">
                <label className="form-label">Description</label>
                <textarea
                  className="form-control"
                  name="description"
                  rows="3"
                  value={formData.description}
                  onChange={handleChange}
                />
              </div>

              <div className="col-12 d-flex gap-2">
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={saving}
                >
                  {saving
                    ? "Saving..."
                    : editingId
                      ? "Update Book"
                      : "Add Book"}
                </button>

                {editingId && (
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={cancelEditing}
                  >
                    Cancel
                  </button>
                )}
              </div>
            </div>
          </form>
        </div>
      </div>

      {/* My Books */}
      <h4 className="mb-3">My Books ({books.length})</h4>

      {books.length === 0 ? (
        <div className="alert alert-info">
          You haven't added any books yet.
        </div>
      ) : (
        <div className="table-responsive mb-5">
          <table className="table table-bordered table-hover align-middle">
            <thead className="table-dark">
              <tr>
                <th>Book</th>
                <th>Author</th>
                <th>Price</th>
                <th>Stock</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {books.map((book) => (
                <tr key={book._id}>
                  <td>{book.title}</td>
                  <td>{book.author}</td>
                  <td>৳{book.price}</td>
                  <td>{book.stock}</td>
                  <td>
                    <div className="d-flex gap-2">
                      <button
                        className="btn btn-sm btn-warning"
                        onClick={() => handleEdit(book)}
                      >
                        Edit
                      </button>

                      <button
                        className="btn btn-sm btn-danger"
                        onClick={() => handleDelete(book._id)}
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Vendor Orders */}
      <h4 className="mb-3">My Orders ({orders.length})</h4>

      {orders.length === 0 ? (
        <div className="alert alert-info">
          No paid orders for your books yet.
        </div>
      ) : (
        orders.map((order) => (
          <div className="card shadow-sm mb-3" key={order._id}>
            <div className="card-header">
              <strong>Order ID:</strong> {order._id}
              <br />
              <strong>Customer:</strong>{" "}
              {order.customer?.name || "Customer"}
              <br />
              <strong>Email:</strong>{" "}
              {order.customer?.email || "Not available"}
              <br />
              <strong>Payment:</strong>{" "}
              <span className="badge bg-success">
                {order.paymentStatus}
              </span>
            </div>

            <div className="card-body">
              {order.items.map((item) => {
                const nextStatus = {
                  Pending: "Processing",
                  Processing: "Shipped",
                  Shipped: "Delivered",
                }[item.status];

                return (
                  <div
                    key={item._id}
                    className="border rounded p-3 mb-2"
                  >
                    <div className="d-flex justify-content-between flex-wrap gap-2">
                      <div>
                        <h6>{item.title}</h6>
                        <p className="mb-1">
                          Quantity: {item.quantity}
                        </p>
                        <p className="mb-1">
                          Price: ৳{item.price}
                        </p>
                        <p className="mb-0">
                          Status:{" "}
                          <span className="badge bg-primary">
                            {item.status}
                          </span>
                        </p>
                      </div>

                      {nextStatus && (
                        <button
                          className="btn btn-success align-self-center"
                          onClick={() =>
                            handleStatusUpdate(
                              order._id,
                              item._id,
                              nextStatus
                            )
                          }
                        >
                          Mark as {nextStatus}
                        </button>
                      )}

                      {item.status === "Delivered" && (
                        <span className="badge bg-success align-self-center">
                          Completed
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ))
      )}
    </div>
  );
}

export default VendorDashboard;
