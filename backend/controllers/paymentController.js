const Payment = require("../models/Payment");
const User = require("../models/User");
const Material = require("../models/Material");
const Admin = require("../models/Admin");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

/**
 * User: Submit payment screenshot
 */
exports.submitPayment = async (req, res) => {
  try {
    const userId = req.user.id;
    const { materialId } = req.body;

    if (!materialId) {
      return res.status(400).json({ message: "Material ID is required" });
    }

    const screenshotPath = req.file
      ? `/uploads/screenshots/${req.file.filename}`
      : null;

    if (!screenshotPath) {
      return res.status(400).json({ message: "Payment screenshot is required" });
    }

    // Check for duplicate screenshots (hash-based detection)
    const screenshotBuffer = fs.readFileSync(
      path.join(__dirname, "..", screenshotPath)
    );
    const screenshotHash = crypto
      .createHash("md5")
      .update(screenshotBuffer)
      .digest("hex");

    const existingPayment = await Payment.findOne({
      screenshotHash,
      material: materialId,
    });

    if (existingPayment) {
      return res.status(400).json({
        message:
          "This screenshot has already been used. Please upload a different payment screenshot.",
      });
    }

    // Check if user already has a pending/verified payment for this material
    const userPayment = await Payment.findOne({
      user: userId,
      material: materialId,
      verified: true,
    });

    if (userPayment) {
      return res.status(400).json({
        message: "You have already been verified for this material",
      });
    }

    // Delete any previous pending payments for this user/material
    await Payment.deleteMany({
      user: userId,
      material: materialId,
      verified: false,
      rejected: false,
    });

    const payment = await Payment.create({
      user: userId,
      material: materialId,
      screenshotPath,
      screenshotHash,
      transactionId: `TXN_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    });

    // Update user payment status
    await User.findByIdAndUpdate(userId, {
      paymentStatus: "pending",
      purchasedMaterial: materialId,
    });

    res.status(201).json({
      message: "Payment screenshot submitted successfully. Pending verification.",
      payment,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

/**
 * Admin: Get all pending payments
 */
exports.getPendingPayments = async (req, res) => {
  try {
    const adminId = req.user.id;
    const admin = await Admin.findById(adminId);

    if (!admin || !admin.material) {
      return res.status(404).json({ message: "No material found" });
    }

    const payments = await Payment.find({
      material: admin.material,
      verified: false,
      rejected: false,
    })
      .populate("user", "name email phone")
      .sort({ createdAt: -1 });

    res.json({ payments });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

/**
 * Admin: Get all payments for their material
 */
exports.getAllPayments = async (req, res) => {
  try {
    const adminId = req.user.id;
    const admin = await Admin.findById(adminId);

    if (!admin || !admin.material) {
      return res.status(404).json({ message: "No material found" });
    }

    const payments = await Payment.find({ material: admin.material })
      .populate("user", "name email phone")
      .sort({ createdAt: -1 });

    res.json({ payments });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

/**
 * Admin: Verify a payment (approve)
 */
exports.verifyPayment = async (req, res) => {
  try {
    const { paymentId } = req.params;
    const adminId = req.user.id;

    const admin = await Admin.findById(adminId);
    if (!admin) {
      return res.status(404).json({ message: "Admin not found" });
    }

    const payment = await Payment.findById(paymentId);
    if (!payment) {
      return res.status(404).json({ message: "Payment not found" });
    }

    // Ensure this payment belongs to the admin's material
    if (payment.material.toString() !== admin.material?.toString()) {
      return res.status(403).json({ message: "Unauthorized" });
    }

    payment.verified = true;
    payment.verifiedAt = new Date();
    await payment.save();

    // Update user status
    await User.findByIdAndUpdate(payment.user, {
      paymentStatus: "verified",
      purchasedMaterial: payment.material,
    });

    // Increment admin total sales
    await Admin.findByIdAndUpdate(adminId, { $inc: { totalSales: 1 } });

    res.json({ message: "Payment verified successfully", payment });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

/**
 * Admin: Reject a payment
 */
exports.rejectPayment = async (req, res) => {
  try {
    const { paymentId } = req.params;
    const adminId = req.user.id;

    const admin = await Admin.findById(adminId);
    if (!admin) {
      return res.status(404).json({ message: "Admin not found" });
    }

    const payment = await Payment.findById(paymentId);
    if (!payment) {
      return res.status(404).json({ message: "Payment not found" });
    }

    if (payment.material.toString() !== admin.material?.toString()) {
      return res.status(403).json({ message: "Unauthorized" });
    }

    payment.rejected = true;
    await payment.save();

    await User.findByIdAndUpdate(payment.user, {
      paymentStatus: "rejected",
    });

    res.json({ message: "Payment rejected", payment });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

/**
 * User: Get my payment status
 */
exports.getMyPaymentStatus = async (req, res) => {
  try {
    const userId = req.user.id;
    const user = await User.findById(userId).populate("purchasedMaterial");
    const payment = await Payment.findOne({ user: userId }).sort({
      createdAt: -1,
    });

    res.json({
      paymentStatus: user.paymentStatus,
      material: user.purchasedMaterial,
      payment: payment || null,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

/**
 * Admin: Get sales statistics
 */
exports.getSalesStats = async (req, res) => {
  try {
    const adminId = req.user.id;
    const admin = await Admin.findById(adminId);

    if (!admin || !admin.material) {
      return res.status(404).json({ message: "No material found" });
    }

    const totalPayments = await Payment.countDocuments({
      material: admin.material,
    });
    const verifiedPayments = await Payment.countDocuments({
      material: admin.material,
      verified: true,
    });
    const pendingPayments = await Payment.countDocuments({
      material: admin.material,
      verified: false,
      rejected: false,
    });
    const rejectedPayments = await Payment.countDocuments({
      material: admin.material,
      rejected: true,
    });

    // Get daily sales for the last 30 days
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const dailySales = await Payment.aggregate([
      {
        $match: {
          material: admin.material,
          verified: true,
          verifiedAt: { $gte: thirtyDaysAgo },
        },
      },
      {
        $group: {
          _id: {
            $dateToString: { format: "%Y-%m-%d", date: "$verifiedAt" },
          },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    // Get revenue data
    const material = await Material.findById(admin.material);
    const revenue = verifiedPayments * (material?.price || 0);

    res.json({
      totalPayments,
      verifiedPayments,
      pendingPayments,
      rejectedPayments,
      totalSales: admin.totalSales,
      revenue,
      dailySales,
      material: material || null,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
