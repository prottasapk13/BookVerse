
const jwt = require("jsonwebtoken");
const Vendor = require("../models/Vendor");

const protect = (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        message: "Not authorized. Please log in.",
      });
    }

    const token = authHeader.split(" ")[1];

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    req.user = decoded;

    next();
  } catch (error) {
    return res.status(401).json({
      message: "Invalid or expired token",
    });
  }
};

const adminOnly = (req, res, next) => {
  if (req.user && req.user.role === "admin") {
    next();
  } else {
    return res.status(403).json({
      message: "Admin access required",
    });
  }
};

// Only approved vendors can access vendor features
const vendorOnly = async (req, res, next) => {
  try {
    const vendor = await Vendor.findOne({
      user: req.user.id,
      status: "approved",
    });

    if (!vendor) {
      return res.status(403).json({
        message: "Approved vendor access required",
      });
    }

    req.vendor = vendor;
    next();
  } catch (error) {
    console.error("VENDOR AUTH ERROR:", error);

    return res.status(500).json({
      message: "Failed to verify vendor access",
    });
  }
};

module.exports = {
  protect,
  adminOnly,
  vendorOnly,
};
