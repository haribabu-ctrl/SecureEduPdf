const express = require("express");
const adminMiddleware = require("../middleware/adminMiddleware");
const protect = require("../middleware/authMiddleware");
const { uploadScreenshot } = require("../middleware/uploadMiddleware");
const {
  submitPayment,
  getPendingPayments,
  getAllPayments,
  verifyPayment,
  rejectPayment,
  getMyPaymentStatus,
  getSalesStats,
} = require("../controllers/paymentController");

const router = express.Router();

// User: Submit payment screenshot
router.post(
  "/payment/submit",
  protect,
  (req, res, next) => {
    const upload = require("multer").single("screenshot");
    upload(req, res, (err) => {
      if (err) {
        return res.status(400).json({ message: err.message });
      }
      next();
    });
  },
  submitPayment
);

// User: Get my payment status
router.get("/payment/status", protect, getMyPaymentStatus);

// Admin: Get pending payments
router.get("/payment/pending", adminMiddleware, getPendingPayments);

// Admin: Get all payments
router.get("/payment/all", adminMiddleware, getAllPayments);

// Admin: Verify payment
router.put("/payment/verify/:paymentId", adminMiddleware, verifyPayment);

// Admin: Reject payment
router.put("/payment/reject/:paymentId", adminMiddleware, rejectPayment);

// Admin: Get sales stats
router.get("/payment/stats", adminMiddleware, getSalesStats);

module.exports = router;
