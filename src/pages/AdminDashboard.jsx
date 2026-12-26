
import { useEffect, useState } from "react";
import "./AdminDashboard.css";

const API = "https://bookverse-backend-hy7j.onrender.com/api";

function AdminDashboard() {
  const [books, setBooks] = useState([]);
  const [orders, setOrders] = useState([]);
  const [users, setUsers] = useState([]);
  const [coupons, setCoupons] = useState([]);
  const [vendorApplications, setVendorApplications] = useState([]);
  const [rejectionReasons, setRejectionReasons] = useState({});

  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");

  const [formData, setFormData] = useState({
    title: "",
    author: "",
    description: "",
    price: "",
    category: "",
    image: "",
    stock: "",
  });

  const [editingId, setEditingId] = useState(null);

  // COUPON FORM
  const [couponForm, setCouponForm] = useState({
    code: "",
    discountType: "percentage",
    discountValue: "",
    minOrderAmount: "0",
    maxDiscount: "",
    usageLimit: "",
    expiryDate: "",
  });

  const token = localStorage.getItem("token");

  const authHeaders = {
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`,
  };

  // =====================================================
  // FETCH BOOKS
  // =====================================================

  const fetchBooks = async () => {
    try {
      const response = await fetch(`${API}/books`);
      const data = await response.json();

      if (response.ok) {
        setBooks(data);
      } else {
        setMessage(data.message || "Failed to load books");
      }
    } catch (error) {
      console.error("FETCH BOOKS ERROR:", error);
      setMessage("Unable to connect to server");
    }
  };

  // =====================================================
  // FETCH ORDERS
  // =====================================================

  const fetchOrders = async () => {
    try {
      const response = await fetch(`${API}/orders`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (response.ok) {
        setOrders(data);
      } else {
        setMessage(data.message || "Failed to load orders");
      }
    } catch (error) {
      console.error("FETCH ORDERS ERROR:", error);
    }
  };

  // =====================================================
  // FETCH USERS
  // =====================================================

  const fetchUsers = async () => {
    try {
      const response = await fetch(`${API}/admin/users`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (response.ok) {
        setUsers(data);
      } else {
        setMessage(data.message || "Failed to load users");
      }
    } catch (error) {
      console.error("FETCH USERS ERROR:", error);
    }
  };

  // =====================================================
  // FETCH COUPONS
  // =====================================================

  const fetchCoupons = async () => {
    try {
      const response = await fetch(`${API}/coupons`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (response.ok) {
        setCoupons(data);
      } else {
        setMessage(data.message || "Failed to load coupons");
      }
    } catch (error) {
      console.error("FETCH COUPONS ERROR:", error);
      setMessage("Unable to load coupons");
    }
  };

  // =====================================================
// FETCH VENDOR APPLICATIONS
// =====================================================

const fetchVendorApplications = async () => {
  try {
    const response = await fetch(`${API}/vendors/applications`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    const data = await response.json();

    if (response.ok) {
      setVendorApplications(data);
    } else {
      setMessage(data.message || "Failed to load vendor applications");
    }
  } catch (error) {
    console.error("FETCH VENDOR APPLICATIONS ERROR:", error);
    setMessage("Unable to load vendor applications");
  }
};

  // =====================================================
// APPROVE VENDOR APPLICATION
// =====================================================

const handleApproveVendor = async (id) => {
  const confirmed = window.confirm(
    "Are you sure you want to approve this vendor?"
  );

  if (!confirmed) return;

  try {
    const response = await fetch(`${API}/vendors/${id}/approve`, {
      method: "PUT",
      headers: authHeaders,
    });

    const data = await response.json();

    if (!response.ok) {
      setMessage(data.message || "Failed to approve vendor");
      return;
    }

    setMessage("Vendor approved successfully!");
    await Promise.all([fetchVendorApplications(), fetchUsers()]);
  } catch (error) {
    console.error("APPROVE VENDOR ERROR:", error);
    setMessage("Unable to connect to server");
  }
};

// =====================================================
// REJECT VENDOR APPLICATION
// =====================================================

const handleRejectVendor = async (id) => {
  const rejectionReason = rejectionReasons[id]?.trim();

  if (!rejectionReason) {
    setMessage("Please enter a rejection reason.");
    return;
  }

  const confirmed = window.confirm(
    "Are you sure you want to reject this application?"
  );

  if (!confirmed) return;

  try {
    const response = await fetch(`${API}/vendors/${id}/reject`, {
      method: "PUT",
      headers: authHeaders,
      body: JSON.stringify({ rejectionReason }),
    });

    const data = await response.json();

    if (!response.ok) {
      setMessage(data.message || "Failed to reject vendor");
      return;
    }

    setMessage("Vendor application rejected.");
    setRejectionReasons((prev) => ({
      ...prev,
      [id]: "",
    }));

    await fetchVendorApplications();
  } catch (error) {
    console.error("REJECT VENDOR ERROR:", error);
    setMessage("Unable to connect to server");
  }
  };

  // =====================================================
  // LOAD DATA
  // =====================================================

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);

  await Promise.all([
  fetchBooks(),
  fetchOrders(),
  fetchUsers(),
  fetchCoupons(),
  fetchVendorApplications(),
  ]);

      setLoading(false);
    };

    loadData();
  }, []);

  // =====================================================
  // BOOK FORM CHANGE
  // =====================================================

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  // =====================================================
  // ADD / UPDATE BOOK
  // =====================================================

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      const url = editingId
        ? `${API}/books/${editingId}`
        : `${API}/books`;

      const method = editingId ? "PUT" : "POST";

      const response = await fetch(url, {
        method,
        headers: authHeaders,
        body: JSON.stringify({
          title: formData.title,
          author: formData.author,
          description: formData.description,
          price: Number(formData.price),
          category: formData.category,
          image: formData.image,
          stock: Number(formData.stock || 0),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setMessage(data.message || "Book operation failed");
        return;
      }

      setMessage(
        editingId
          ? "Book updated successfully!"
          : "Book added successfully!"
      );

      resetForm();
      await fetchBooks();
    } catch (error) {
      console.error("BOOK SAVE ERROR:", error);
      setMessage("Unable to connect to server");
    }
  };

  // =====================================================
  // EDIT BOOK
  // =====================================================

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

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  // =====================================================
  // DELETE BOOK
  // =====================================================

  const handleDelete = async (id) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this book?"
    );

    if (!confirmed) return;

    try {
      const response = await fetch(`${API}/books/${id}`, {
        method: "DELETE",
        headers: authHeaders,
      });

      const data = await response.json();

      if (!response.ok) {
        setMessage(data.message || "Failed to delete book");
        return;
      }

      setMessage("Book deleted successfully!");
      await fetchBooks();
    } catch (error) {
      console.error("DELETE BOOK ERROR:", error);
      setMessage("Unable to connect to server");
    }
  };

  // =====================================================
  // UPDATE ORDER STATUS
  // =====================================================

  const handleOrderStatus = async (id, status) => {
    try {
      const response = await fetch(`${API}/orders/${id}`, {
        method: "PUT",
        headers: authHeaders,
        body: JSON.stringify({ status }),
      });

      const data = await response.json();

      if (!response.ok) {
        setMessage(data.message || "Failed to update order");
        return;
      }

      setMessage("Order status updated!");
      await fetchOrders();
    } catch (error) {
      console.error("ORDER UPDATE ERROR:", error);
      setMessage("Unable to connect to server");
    }
  };

  // =====================================================
  // UPDATE USER ROLE
  // =====================================================

  const handleUserRole = async (id, role) => {
    try {
      const response = await fetch(`${API}/admin/users/${id}`, {
        method: "PUT",
        headers: authHeaders,
        body: JSON.stringify({ role }),
      });

      const data = await response.json();

      if (!response.ok) {
        setMessage(data.message || "Failed to update user");
        return;
      }

      setMessage("User role updated successfully!");
      await fetchUsers();
    } catch (error) {
      console.error("UPDATE USER ERROR:", error);
      setMessage("Unable to connect to server");
    }
  };

  // =====================================================
  // DELETE USER
  // =====================================================

  const handleDeleteUser = async (id) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this user?"
    );

    if (!confirmed) return;

    try {
      const response = await fetch(`${API}/admin/users/${id}`, {
        method: "DELETE",
        headers: authHeaders,
      });

      const data = await response.json();

      if (!response.ok) {
        setMessage(data.message || "Failed to delete user");
        return;
      }

      setMessage("User deleted successfully!");
      await fetchUsers();
    } catch (error) {
      console.error("DELETE USER ERROR:", error);
      setMessage("Unable to connect to server");
    }
  };

  // =====================================================
  // COUPON FORM CHANGE
  // =====================================================

  const handleCouponChange = (e) => {
    setCouponForm({
      ...couponForm,
      [e.target.name]: e.target.value,
    });
  };

  // =====================================================
  // CREATE COUPON
  // =====================================================

  const handleCreateCoupon = async (e) => {
    e.preventDefault();

    try {
      const response = await fetch(`${API}/coupons`, {
        method: "POST",
        headers: authHeaders,
        body: JSON.stringify({
          code: couponForm.code.trim().toUpperCase(),
          discountType: couponForm.discountType,
          discountValue: Number(couponForm.discountValue),
          minOrderAmount: Number(couponForm.minOrderAmount || 0),
          maxDiscount:
            couponForm.maxDiscount === ""
              ? null
              : Number(couponForm.maxDiscount),
          usageLimit:
            couponForm.usageLimit === ""
              ? null
              : Number(couponForm.usageLimit),
          expiryDate: `${couponForm.expiryDate}T23:59:59`,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setMessage(data.message || "Failed to create coupon");
        return;
      }

      setMessage("Coupon created successfully!");

      setCouponForm({
        code: "",
        discountType: "percentage",
        discountValue: "",
        minOrderAmount: "0",
        maxDiscount: "",
        usageLimit: "",
        expiryDate: "",
      });

      await fetchCoupons();
    } catch (error) {
      console.error("CREATE COUPON ERROR:", error);
      setMessage("Unable to connect to server");
    }
  };

  // =====================================================
  // ACTIVATE / DEACTIVATE COUPON
  // =====================================================

  const handleCouponStatus = async (id, isActive) => {
    try {
      const response = await fetch(`${API}/coupons/${id}`, {
        method: "PATCH",
        headers: authHeaders,
        body: JSON.stringify({ isActive }),
      });

      const data = await response.json();

      if (!response.ok) {
        setMessage(data.message || "Failed to update coupon");
        return;
      }

      setMessage("Coupon status updated successfully!");
      await fetchCoupons();
    } catch (error) {
      console.error("COUPON STATUS ERROR:", error);
      setMessage("Unable to connect to server");
    }
  };

  // =====================================================
  // RESET BOOK FORM
  // =====================================================

  const resetForm = () => {
    setEditingId(null);

    setFormData({
      title: "",
      author: "",
      description: "",
      price: "",
      category: "",
      image: "",
      stock: "",
    });
  };

  // =====================================================
  // LOADING
  // =====================================================

  if (loading) {
    return (
      <div className="container py-5 text-center">
        <h3>Loading Admin Dashboard...</h3>
      </div>
    );
  }

  // =====================================================
  // DASHBOARD
  // =====================================================

  return (
    <div className="admin-dashboard container py-5">

      <h1 className="text-center mb-4">
        Admin Dashboard
      </h1>

      {message && (
        <div className="alert alert-info alert-dismissible">
          {message}
          <button
            type="button"
            className="btn-close"
            onClick={() => setMessage("")}
          />
        </div>
      )}

      {/* =================================================
          ADD / EDIT BOOK
      ================================================= */}

      <div className="card shadow-sm mb-5">
        <div className="card-body">

          <h3 className="mb-4">
            {editingId ? "Edit Book" : "Add New Book"}
          </h3>

          <form onSubmit={handleSubmit}>
            <div className="row">

              <div className="col-md-6 mb-3">
                <label className="form-label">Title</label>
                <input
                  type="text"
                  name="title"
                  className="form-control"
                  value={formData.title}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="col-md-6 mb-3">
                <label className="form-label">Author</label>
                <input
                  type="text"
                  name="author"
                  className="form-control"
                  value={formData.author}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="col-md-6 mb-3">
                <label className="form-label">Price</label>
                <input
                  type="number"
                  name="price"
                  className="form-control"
                  value={formData.price}
                  onChange={handleChange}
                  min="0"
                  required
                />
              </div>

              <div className="col-md-6 mb-3">
                <label className="form-label">Stock</label>
                <input
                  type="number"
                  name="stock"
                  className="form-control"
                  value={formData.stock}
                  onChange={handleChange}
                  min="0"
                />
              </div>

              <div className="col-md-6 mb-3">
                <label className="form-label">Category</label>
                <input
                  type="text"
                  name="category"
                  className="form-control"
                  value={formData.category}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="col-md-6 mb-3">
                <label className="form-label">Image URL</label>
                <input
                  type="url"
                  name="image"
                  className="form-control"
                  placeholder="https://example.com/book.jpg"
                  value={formData.image}
                  onChange={handleChange}
                />
              </div>

              <div className="col-12 mb-3">
                <label className="form-label">Description</label>
                <textarea
                  name="description"
                  className="form-control"
                  rows="4"
                  value={formData.description}
                  onChange={handleChange}
                  required
                />
              </div>

            </div>

            <button type="submit" className="btn btn-primary me-2">
              {editingId ? "Update Book" : "Add Book"}
            </button>

            {editingId && (
              <button
                type="button"
                className="btn btn-secondary"
                onClick={resetForm}
              >
                Cancel Edit
              </button>
            )}
          </form>
        </div>
      </div>

      {/* =================================================
          MANAGE BOOKS
      ================================================= */}

      <div className="card shadow-sm mb-5">
        <div className="card-body">

          <h3 className="mb-4">Manage Books</h3>

          {books.length === 0 ? (
            <p>No books available.</p>
          ) : (
            <div className="table-responsive">
              <table className="table table-bordered table-hover">

                <thead>
                  <tr>
                    <th>Image</th>
                    <th>Title</th>
                    <th>Author</th>
                    <th>Price</th>
                    <th>Category</th>
                    <th>Stock</th>
                    <th>Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {books.map((book) => (
                    <tr key={book._id}>
                      <td>
                        {book.image ? (
                          <img
                            src={book.image}
                            alt={book.title}
                            style={{
                              width: "60px",
                              height: "80px",
                              objectFit: "cover",
                            }}
                          />
                        ) : (
                          "No image"
                        )}
                      </td>

                      <td>{book.title}</td>
                      <td>{book.author}</td>
                      <td>৳{book.price}</td>
                      <td>{book.category}</td>
                      <td>{book.stock ?? 0}</td>

                      <td>
                        <button
                          className="btn btn-warning btn-sm me-2"
                          onClick={() => handleEdit(book)}
                        >
                          Edit
                        </button>

                        <button
                          className="btn btn-danger btn-sm"
                          onClick={() => handleDelete(book._id)}
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>

              </table>
            </div>
          )}
        </div>
      </div>

      {/* =================================================
          MANAGE COUPONS
      ================================================= */}

      <div className="card shadow-sm mb-5">
        <div className="card-body">

          <h3 className="mb-4">Manage Coupons</h3>

          <h5 className="mb-3">Create New Coupon</h5>

          <form onSubmit={handleCreateCoupon}>
            <div className="row">

              <div className="col-md-6 mb-3">
                <label className="form-label">Coupon Code</label>
                <input
                  type="text"
                  name="code"
                  className="form-control"
                  placeholder="Example: BOOK10"
                  value={couponForm.code}
                  onChange={handleCouponChange}
                  required
                />
              </div>

              <div className="col-md-6 mb-3">
                <label className="form-label">Discount Type</label>
                <select
                  name="discountType"
                  className="form-select"
                  value={couponForm.discountType}
                  onChange={handleCouponChange}
                >
                  <option value="percentage">Percentage (%)</option>
                  <option value="fixed">Fixed Amount (৳)</option>
                </select>
              </div>

              <div className="col-md-6 mb-3">
                <label className="form-label">
                  Discount Value
                </label>
                <input
                  type="number"
                  name="discountValue"
                  className="form-control"
                  placeholder="Enter discount"
                  value={couponForm.discountValue}
                  onChange={handleCouponChange}
                  min="1"
                  max={
                    couponForm.discountType === "percentage"
                      ? "100"
                      : undefined
                  }
                  required
                />
              </div>

              <div className="col-md-6 mb-3">
                <label className="form-label">
                  Minimum Order Amount (৳)
                </label>
                <input
                  type="number"
                  name="minOrderAmount"
                  className="form-control"
                  value={couponForm.minOrderAmount}
                  onChange={handleCouponChange}
                  min="0"
                />
              </div>

              <div className="col-md-6 mb-3">
                <label className="form-label">
                  Maximum Discount (৳)
                </label>
                <input
                  type="number"
                  name="maxDiscount"
                  className="form-control"
                  placeholder="Leave empty for no limit"
                  value={couponForm.maxDiscount}
                  onChange={handleCouponChange}
                  min="0"
                />
              </div>

              <div className="col-md-6 mb-3">
                <label className="form-label">
                  Usage Limit
                </label>
                <input
                  type="number"
                  name="usageLimit"
                  className="form-control"
                  placeholder="Leave empty for unlimited"
                  value={couponForm.usageLimit}
                  onChange={handleCouponChange}
                  min="1"
                />
              </div>

              <div className="col-md-6 mb-3">
                <label className="form-label">
                  Expiry Date
                </label>
                <input
                  type="date"
                  name="expiryDate"
                  className="form-control"
                  value={couponForm.expiryDate}
                  onChange={handleCouponChange}
                  min={new Date().toLocaleDateString("en-CA")}
                  required
                />
              </div>

            </div>

            <button type="submit" className="btn btn-primary">
              Create Coupon
            </button>
          </form>

          <hr className="my-4" />

          <h5 className="mb-3">Existing Coupons</h5>

          {coupons.length === 0 ? (
            <p>No coupons available.</p>
          ) : (
            <div className="table-responsive">
              <table className="table table-bordered table-hover">

                <thead>
                  <tr>
                    <th>Code</th>
                    <th>Discount</th>
                    <th>Minimum Order</th>
                    <th>Usage</th>
                    <th>Expiry Date</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>

                <tbody>
                  {coupons.map((coupon) => (
                    <tr key={coupon._id}>

                      <td>
                        <strong>{coupon.code}</strong>
                      </td>

                      <td>
                        {coupon.discountType === "percentage"
                          ? `${coupon.discountValue}%`
                          : `৳${coupon.discountValue}`}
                      </td>

                      <td>
                        ৳{coupon.minOrderAmount ?? 0}
                      </td>

                      <td>
                        {coupon.usedCount ?? 0} /{" "}
                        {coupon.usageLimit ?? "Unlimited"}
                      </td>

                      <td>
                        {new Date(
                          coupon.expiryDate
                        ).toLocaleDateString()}
                      </td>

                      <td>
                        <span
                          className={`badge ${
                            coupon.isActive
                              ? "bg-success"
                              : "bg-secondary"
                          }`}
                        >
                          {coupon.isActive ? "Active" : "Inactive"}
                        </span>
                      </td>

                      <td>
                        <button
                          className={`btn btn-sm ${
                            coupon.isActive
                              ? "btn-warning"
                              : "btn-success"
                          }`}
                          onClick={() =>
                            handleCouponStatus(
                              coupon._id,
                              !coupon.isActive
                            )
                          }
                        >
                          {coupon.isActive
                            ? "Deactivate"
                            : "Activate"}
                        </button>
                      </td>

                    </tr>
                  ))}
                </tbody>

              </table>
            </div>
          )}

        </div>
      </div>


      {/* =================================================
          VENDOR APPLICATIONS
      ================================================= */}

      <div className="card shadow-sm mb-5">
        <div className="card-body">
          <h3 className="mb-4">Vendor Applications</h3>

          {vendorApplications.length === 0 ? (
            <p>No vendor applications found.</p>
          ) : (
            <div className="table-responsive">
              <table className="table table-bordered table-hover align-middle">
                <thead>
                  <tr>
                    <th>Applicant</th>
                    <th>Shop Details</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {vendorApplications.map((application) => (
                    <tr key={application._id}>
                      <td>
                        <strong>
                          {application.user?.name || "Unknown"}
                        </strong>
                        <br />
                        <small>
                          {application.user?.email || "No email"}
                        </small>
                      </td>

                      <td>
                        <strong>{application.shopName}</strong>
                        <br />
                        Phone: {application.phone}
                        <br />
                        Address: {application.address}
                        <br />
                        <small>{application.description}</small>
                      </td>

                      <td>
                        <span
                          className={`badge ${
                            application.status === "approved"
                              ? "bg-success"
                              : application.status === "rejected"
                              ? "bg-danger"
                              : "bg-warning text-dark"
                          }`}
                        >
                          {application.status}
                        </span>

                        {application.rejectionReason && (
                          <p className="small text-danger mt-2 mb-0">
                            Reason: {application.rejectionReason}
                          </p>
                        )}
                      </td>

                      <td>
                        {application.status === "pending" ? (
                          <>
                            <button
                              className="btn btn-success btn-sm mb-2"
                              onClick={() =>
                                handleApproveVendor(application._id)
                              }
                            >
                              Approve
                            </button>

                            <textarea
                              className="form-control form-control-sm mb-2"
                              rows="2"
                              placeholder="Enter rejection reason"
                              value={
                                rejectionReasons[application._id] || ""
                              }
                              onChange={(e) =>
                                setRejectionReasons((prev) => ({
                                  ...prev,
                                  [application._id]: e.target.value,
                                }))
                              }
                            />

                            <button
                              className="btn btn-danger btn-sm"
                              onClick={() =>
                                handleRejectVendor(application._id)
                              }
                            >
                              Reject
                            </button>
                          </>
                        ) : (
                          <span className="text-muted">
                            No action available
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>


      {/* =================================================
          MANAGE USERS
      ================================================= */}

      <div className="card shadow-sm mb-5">
        <div className="card-body">

          <h3 className="mb-4">Manage Users</h3>

          {users.length === 0 ? (
            <p>No users found.</p>
          ) : (
            <div className="table-responsive">
              <table className="table table-bordered table-hover">

                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Role</th>
                    <th>Joined</th>
                    <th>Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {users.map((user) => (
                    <tr key={user._id}>

                      <td>{user.name}</td>
                      <td>{user.email}</td>

                      <td>
                        <span
                          className={`badge ${
                            user.role === "admin"
                              ? "bg-danger"
                              : "bg-primary"
                          }`}
                        >
                          {user.role === "admin"
                            ? "Administrator"
                            : "Customer"}
                        </span>
                      </td>

                      <td>
                        {user.createdAt
                          ? new Date(
                              user.createdAt
                            ).toLocaleDateString()
                          : "N/A"}
                      </td>

                      <td>
                        <select
                          className="form-select form-select-sm d-inline-block me-2"
                          style={{ width: "140px" }}
                          value={user.role}
                          onChange={(e) =>
                            handleUserRole(
                              user._id,
                              e.target.value
                            )
                          }
                        >
                          <option value="customer">
                            Customer
                          </option>
                          <option value="admin">
                            Admin
                          </option>
                        </select>

                        <button
                          className="btn btn-danger btn-sm mt-2 mt-md-0"
                          onClick={() =>
                            handleDeleteUser(user._id)
                          }
                        >
                          Delete
                        </button>
                      </td>

                    </tr>
                  ))}
                </tbody>

              </table>
            </div>
          )}
        </div>
      </div>

      {/* =================================================
          MANAGE ORDERS
      ================================================= */}

      <div className="card shadow-sm manage-orders-card">
        <div className="card-body">

          <h3 className="mb-4">Manage Orders</h3>

          {orders.length === 0 ? (
            <p>No orders found.</p>
          ) : (
            <div className="table-responsive">
              <table className="table table-bordered table-hover">

                <thead>
                  <tr>
                    <th>Order ID</th>
                    <th>Customer</th>
                    <th>Total</th>
                    <th>Status</th>
                    <th>Update Status</th>
                  </tr>
                </thead>

                <tbody>
                  {orders.map((order) => (
                    <tr key={order._id}>

                      <td>{order._id}</td>

                      <td>
                        {order.user?.name}
                        <br />
                        <small>{order.user?.email}</small>
                      </td>

                      <td>৳{order.totalAmount}</td>

                      <td>{order.status}</td>

                      <td>
                        <select
                          className="form-select"
                          value={order.status}
                          onChange={(e) =>
                            handleOrderStatus(
                              order._id,
                              e.target.value
                            )
                          }
                        >
                          <option value="Pending">Pending</option>
                          <option value="Processing">Processing</option>
                          <option value="Shipped">Shipped</option>
                          <option value="Delivered">Delivered</option>
                          <option value="Cancelled">Cancelled</option>
                        </select>
                      </td>

                    </tr>
                  ))}
                </tbody>

              </table>
            </div>
          )}
        </div>
      </div>

    </div>
  );
}

export default AdminDashboard;
