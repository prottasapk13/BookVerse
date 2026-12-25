
const express = require("express");
const User = require("../models/User");
const Vendor = require("../models/Vendor");
const { protect, adminOnly } = require("../middleware/authMiddleware");

const router = express.Router();

// =====================================================
// SUBMIT VENDOR APPLICATION
// POST /api/vendors/apply
// Logged-in customers only
// =====================================================

router.post("/apply", protect, async (req, res) => {
  try {
    if (req.user.role !== "customer") {
      return res.status(403).json({
        message: "Only customers can apply to become vendors",
      });
    }

    const { shopName, description, phone, address } = req.body;

    if (
  typeof shopName !== "string" ||
  !shopName.trim() ||
  typeof phone !== "string" ||
  !phone.trim() ||
  typeof address !== "string" ||
  !address.trim() ||
  (description !== undefined && typeof description !== "string")
  ) {
  return res.status(400).json({
    message: "Shop name, phone and address must be valid text",
  });
  }

    const existingApplication = await Vendor.findOne({
      user: req.user.id,
    });

    if (existingApplication) {
  if (existingApplication.status !== "rejected") {
    return res.status(409).json({
      message: "You have already submitted a vendor application",
      application: existingApplication,
    });
  }

  existingApplication.shopName = shopName.trim();
  existingApplication.description = description?.trim() || "";
  existingApplication.phone = phone.trim();
  existingApplication.address = address.trim();
  existingApplication.status = "pending";
  existingApplication.reviewedBy = null;
  existingApplication.reviewedAt = null;
  existingApplication.rejectionReason = "";

  await existingApplication.save();

  return res.status(200).json({
    message: "Vendor application resubmitted successfully",
    application: existingApplication,
  });
  }

    const vendor = await Vendor.create({
      user: req.user.id,
      shopName: shopName.trim(),
      description: description?.trim() || "",
      phone: phone.trim(),
      address: address.trim(),
      status: "pending",
    });

    res.status(201).json({
      message: "Vendor application submitted successfully",
      application: vendor,
    });
  } catch (error) {
    console.error("VENDOR APPLICATION ERROR:", error);

    res.status(500).json({
      message: "Failed to submit vendor application",
    });
  }
});

// =====================================================
// GET MY VENDOR APPLICATION STATUS
// GET /api/vendors/status
// Logged-in users
// =====================================================

router.get("/status", protect, async (req, res) => {
  try {
    const vendor = await Vendor.findOne({
      user: req.user.id,
    });

    if (!vendor) {
      return res.status(404).json({
        message: "No vendor application found",
      });
    }

    res.status(200).json(vendor);
  } catch (error) {
    console.error("VENDOR STATUS ERROR:", error);

    res.status(500).json({
      message: "Failed to fetch vendor application",
    });
  }
});

// =====================================================
// GET ALL VENDOR APPLICATIONS
// GET /api/vendors/applications
// ADMIN ONLY
// =====================================================

router.get("/applications", protect, adminOnly, async (req, res) => {
  try {
    const vendors = await Vendor.find()
      .populate("user", "name email")
      .populate("reviewedBy", "name email")
      .sort({ createdAt: -1 });

    res.status(200).json(vendors);
  } catch (error) {
    console.error("GET VENDOR APPLICATIONS ERROR:", error);

    res.status(500).json({
      message: "Failed to fetch vendor applications",
    });
  }
});

// PUT /api/vendors/:id/approve (admin only)
router.put("/:id/approve", protect, adminOnly, async (req, res) => {
  try {
    const vendor = await Vendor.findById(req.params.id);

    if (!vendor) {
      return res.status(404).json({
        message: "Vendor application not found",
      });
    }

    if (vendor.status !== "pending") {
      return res.status(400).json({
        message: "This application has already been reviewed",
      });
    }

    vendor.status = "approved";
    vendor.reviewedBy = req.user.id;
    vendor.reviewedAt = new Date();
    vendor.rejectionReason = "";

    await vendor.save();

    await User.findByIdAndUpdate(vendor.user, {
      role: "vendor",
    });

    res.status(200).json({
      message: "Vendor approved successfully",
      application: vendor,
    });
  } catch (error) {
    console.error("VENDOR APPROVAL ERROR:", error);
    res.status(500).json({
      message: "Failed to approve vendor",
    });
  }
});
// PUT /api/vendors/:id/reject (admin only)
router.put("/:id/reject", protect, adminOnly, async (req, res) => {
  try {
    const vendor = await Vendor.findById(req.params.id);

    if (!vendor) {
      return res.status(404).json({
        message: "Vendor application not found",
      });
    }

    if (vendor.status !== "pending") {
      return res.status(400).json({
        message: "This application has already been reviewed",
      });
    }

    const { rejectionReason } = req.body;

    if (
  typeof rejectionReason !== "string" ||
  !rejectionReason.trim()
  ) {
      return res.status(400).json({
        message: "Please provide a rejection reason",
      });
    }

    vendor.status = "rejected";
    vendor.reviewedBy = req.user.id;
    vendor.reviewedAt = new Date();
    vendor.rejectionReason = rejectionReason.trim();

    await vendor.save();

    res.status(200).json({
      message: "Vendor application rejected",
      application: vendor,
    });
  } catch (error) {
    console.error("VENDOR REJECTION ERROR:", error);
    res.status(500).json({
      message: "Failed to reject vendor application",
    });
  }
});
module.exports = router;
