const express = require("express");
const adminMiddleware = require("../middleware/adminMiddleware");
const {
  getProfile,
  getDashboard,
  updateProfile,
} = require("../controllers/adminController");

const router = express.Router();

// Admin: Get profile
router.get("/admin/profile", adminMiddleware, getProfile);

// Admin: Get dashboard
router.get("/admin/dashboard", adminMiddleware, getDashboard);

// Admin: Update profile
router.put("/admin/profile", adminMiddleware, updateProfile);

module.exports = router;
