
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useCart } from "../context/CartContext";
import "./Cart.css";

function Cart() {
  const {
    cart,
    removeFromCart,
    updateQuantity,
    clearCart,
  } = useCart();

  const [message, setMessage] = useState("");
  const [placingOrder, setPlacingOrder] = useState(false);

  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [city, setCity] = useState("");
  const [postcode, setPostcode] = useState("");

  const [couponCode, setCouponCode] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [checkingCoupon, setCheckingCoupon] = useState(false);

  const navigate = useNavigate();

  const total = cart.reduce(
    (sum, item) => sum + (item.price || 0) * item.quantity,
    0
  );

  const finalTotal = appliedCoupon
    ? appliedCoupon.finalAmount
    : total;

  const applyCoupon = async () => {
    const token = localStorage.getItem("token");

    if (!token) {
      navigate("/login");
      return;
    }

    if (!couponCode.trim()) {
      setMessage("Please enter a coupon code.");
      return;
    }

    try {
      setCheckingCoupon(true);
      setMessage("");

      const response = await fetch(
        "https://bookverse-backend-hy7j.onrender.com/api/coupons/validate",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            code: couponCode.trim(),
            orderAmount: total,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        setAppliedCoupon(null);
        setMessage(data.message || "Invalid coupon.");
        return;
      }

      setAppliedCoupon({
        code: data.couponCode,
        discount: data.discount,
        finalAmount: data.finalAmount,
      });

      setCouponCode(data.couponCode);
      setMessage("Coupon applied successfully!");
    } catch (error) {
      console.error("COUPON ERROR:", error);
      setMessage("Unable to validate coupon.");
    } finally {
      setCheckingCoupon(false);
    }
  };

  const removeCoupon = () => {
    setAppliedCoupon(null);
    setCouponCode("");
    setMessage("Coupon removed.");
  };

  const handleCheckout = async (e) => {
    e.preventDefault();

    const token = localStorage.getItem("token");

    if (!token) {
      navigate("/login");
      return;
    }

    if (cart.length === 0) {
      setMessage("Your cart is empty.");
      return;
    }

    if (!/^[0-9]{11}$/.test(phone.trim())) {
      setMessage("Please enter a valid 11-digit phone number.");
      return;
    }

    try {
      setPlacingOrder(true);
      setMessage("");

      const response = await fetch(
        "https://bookverse-backend-hy7j.onrender.com/api/payment/initiate",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            items: cart.map((item) => ({
              book: item._id,
              quantity: item.quantity,
            })),
            phone,
            address,
            city,
            postcode,
            couponCode: appliedCoupon?.code || null,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        setMessage(data.message || "Payment initiation failed.");
        return;
      }

      if (!data.paymentUrl) {
        setMessage("Payment gateway URL was not received.");
        return;
      }

      window.location.href = data.paymentUrl;
    } catch (error) {
      console.error("CHECKOUT ERROR:", error);
      setMessage("Unable to connect to the server.");
    } finally {
      setPlacingOrder(false);
    }
  };

  if (cart.length === 0) {
    return (
      <div className="cart-page">
        <div className="container cart-empty-container">
          <div className="cart-empty-card">
            <div className="cart-empty-icon">🛒</div>
            <span className="cart-eyebrow">BOOKVERSE COLLECTION</span>
            <h1>Your Shopping Cart</h1>
            <p>Your cart is currently empty. Discover your next favourite book!</p>

            <Link to="/books" className="cart-browse-btn">
              Explore Books
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="cart-page">
      <div className="container cart-container">

        {/* PAGE HEADER */}
        <div className="cart-header">
          <div>
            <span className="cart-eyebrow">YOUR BOOK COLLECTION</span>
            <h1>Shopping Cart</h1>
            <p>Review your selected books before checkout.</p>
          </div>

          <button
            className="cart-clear-btn"
            onClick={clearCart}
          >
            Clear Cart
          </button>
        </div>

        {/* MESSAGE */}
        {message && (
          <div className="cart-message">
            {message}
          </div>
        )}

        <div className="row g-4">

          {/* CART ITEMS */}
          <div className="col-lg-8">
            <div className="cart-items-section">

              <div className="cart-section-heading">
                <h3>Your Selected Books</h3>
                <span>
                  {cart.reduce(
                    (sum, item) => sum + item.quantity,
                    0
                  )} items
                </span>
              </div>

              {cart.map((item) => (
                <div className="cart-book-card" key={item._id}>
                  <div className="cart-book-image">
                    <img
                      src={
                        item.image ||
                        "https://picsum.photos/100/130"
                      }
                      alt={item.title}
                    />
                  </div>

                  <div className="cart-book-details">
                    <h4>{item.title}</h4>
                    <p>{item.author}</p>
                    <strong>৳{item.price}</strong>
                  </div>

                  <div className="cart-quantity">
                    <span>Quantity</span>
                    <div className="quantity-control">
                      <button
                        onClick={() =>
                          updateQuantity(
                            item._id,
                            item.quantity - 1
                          )
                        }
                      >
                        −
                      </button>

                      <span>{item.quantity}</span>

                      <button
                        onClick={() =>
                          updateQuantity(
                            item._id,
                            item.quantity + 1
                          )
                        }
                      >
                        +
                      </button>
                    </div>
                  </div>

                  <div className="cart-item-total">
                    <span>Subtotal</span>
                    <strong>
                      ৳{((item.price || 0) * item.quantity).toFixed(2)}
                    </strong>
                  </div>

                  <button
                    className="cart-remove-btn"
                    onClick={() => removeFromCart(item._id)}
                    aria-label={`Remove ${item.title}`}
                    title="Remove book"
                  >
                    ×
                  </button>
                </div>
              ))}

              <Link to="/books" className="cart-continue-link">
                ← Continue Shopping
              </Link>
            </div>
          </div>

          {/* ORDER SUMMARY */}
          <div className="col-lg-4">
            <div className="cart-summary-card">

              <div className="cart-summary-header">
                <span>BOOKVERSE CHECKOUT</span>
                <h3>Order Summary</h3>
              </div>

              <div className="cart-summary-body">

                <div className="cart-summary-row">
                  <span>Total Items</span>
                  <strong>
                    {cart.reduce(
                      (sum, item) => sum + item.quantity,
                      0
                    )}
                  </strong>
                </div>

                <div className="cart-summary-row">
                  <span>Subtotal</span>
                  <strong>৳{total.toFixed(2)}</strong>
                </div>

                <div className="cart-coupon-section">
                  <h4>Coupon Code</h4>

                  {!appliedCoupon ? (
                    <div className="cart-coupon-input">
                      <input
                        type="text"
                        placeholder="Enter coupon code"
                        value={couponCode}
                        onChange={(e) =>
                          setCouponCode(e.target.value.toUpperCase())
                        }
                      />

                      <button
                        type="button"
                        onClick={applyCoupon}
                        disabled={checkingCoupon}
                      >
                        {checkingCoupon ? "Checking..." : "Apply"}
                      </button>
                    </div>
                  ) : (
                    <div className="cart-coupon-applied">
                      <div>
                        <strong>{appliedCoupon.code}</strong>
                        <span>Coupon applied!</span>
                      </div>

                      <button
                        type="button"
                        onClick={removeCoupon}
                      >
                        Remove
                      </button>
                    </div>
                  )}
                </div>

                {appliedCoupon && (
                  <div className="cart-summary-row cart-discount">
                    <span>Discount</span>
                    <strong>
                      -৳{appliedCoupon.discount.toFixed(2)}
                    </strong>
                  </div>
                )}

                <div className="cart-final-total">
                  <span>Final Total</span>
                  <strong>৳{finalTotal.toFixed(2)}</strong>
                </div>

                <div className="cart-delivery-section">
                  <h4>Delivery Information</h4>

                  <form onSubmit={handleCheckout}>

                    <div className="cart-form-group">
                      <label>Phone Number</label>
                      <input
                        type="tel"
                        placeholder="01XXXXXXXXX"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        pattern="[0-9]{11}"
                        maxLength="11"
                        required
                      />
                    </div>

                    <div className="cart-form-group">
                      <label>Street Address</label>
                      <textarea
                        rows="2"
                        placeholder="House, road, area"
                        value={address}
                        onChange={(e) => setAddress(e.target.value)}
                        required
                      />
                    </div>

                    <div className="cart-form-group">
                      <label>City</label>
                      <input
                        type="text"
                        placeholder="Your city"
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        required
                      />
                    </div>

                    <div className="cart-form-group">
                      <label>Postcode</label>
                      <input
                        type="text"
                        placeholder="Your postcode"
                        value={postcode}
                        onChange={(e) => setPostcode(e.target.value)}
                        required
                      />
                    </div>

                    <button
                      type="submit"
                      className="cart-checkout-btn"
                      disabled={placingOrder}
                    >
                      {placingOrder
                        ? "Connecting to Payment..."
                        : "Proceed to Payment →"}
                    </button>
                  </form>

                  <p className="cart-secure-note">
                    🔒 You will be redirected to the secure payment gateway.
                  </p>
                </div>

              </div>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}

export default Cart;
