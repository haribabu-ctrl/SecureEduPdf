const express = require("express");
const protect = require("../middleware/authMiddleware");
const adminMiddleware = require("../middleware/adminMiddleware");
const { uploadPDF, uploadImage } = require("../middleware/uploadMiddleware");
const {
  uploadMaterial,
  updateMaterial,
  getMaterial,
  getMyMaterial,
  getAllMaterials,
} = require("../controllers/materialController");

const router = express.Router();

// Admin: Upload material
router.post(
  "/material/upload",
  adminMiddleware,
  (req, res, next) => {
    // Use multer fields for multiple file uploads
    const upload = require("multer").fields([
      { name: "pdf", maxCount: 1 },
      { name: "qr", maxCount: 1 },
    ]);
    upload(req, res, (err) => {
      if (err) {
        return res.status(400).json({ message: err.message });
      }
      next();
    });
  },
  uploadMaterial
);

// Admin: Update material
router.put(
  "/material/update",
  adminMiddleware,
  (req, res, next) => {
    const upload = require("multer").fields([
      { name: "pdf", maxCount: 1 },
      { name: "qr", maxCount: 1 },
    ]);
    upload(req, res, (err) => {
      if (err) {
        return res.status(400).json({ message: err.message });
      }
      next();
    });
  },
  updateMaterial
);

// Admin: Get my material
router.get("/material/my", adminMiddleware, getMyMaterial);

// Get material by ID (authenticated)
router.get("/material/:id", protect, getMaterial);

// Get all materials
router.get("/materials", protect, getAllMaterials);

module.exports = router;
