const Material = require("../models/Material");
const Admin = require("../models/Admin");

/**
 * Admin: Upload material (PDF + details)
 */
exports.uploadMaterial = async (req, res) => {
  try {
    const { title, description, price, expiryDays } = req.body;
    const adminId = req.user.id;

    if (!title || !price) {
      return res.status(400).json({ message: "Title and price are required" });
    }

    const pdfUrl = req.files?.pdf ? `/uploads/pdfs/${req.files.pdf[0].filename}` : null;
    const qrImage = req.files?.qr ? `/uploads/images/${req.files.qr[0].filename}` : null;

    if (!pdfUrl) {
      return res.status(400).json({ message: "PDF file is required" });
    }

    const material = await Material.create({
      title,
      description: description || "",
      pdfUrl,
      qrImage,
      price: Number(price),
      expiryDays: Number(expiryDays) || 30,
      createdBy: adminId,
    });

    // Link material to admin
    await Admin.findByIdAndUpdate(adminId, { material: material._id });

    res.status(201).json({
      message: "Material uploaded successfully",
      material,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

/**
 * Admin: Update material
 */
exports.updateMaterial = async (req, res) => {
  try {
    const { title, description, price, expiryDays } = req.body;
    const adminId = req.user.id;

    const admin = await Admin.findById(adminId);
    if (!admin || !admin.material) {
      return res.status(404).json({ message: "No material found for this admin" });
    }

    const updateData = {};
    if (title) updateData.title = title;
    if (description !== undefined) updateData.description = description;
    if (price) updateData.price = Number(price);
    if (expiryDays) updateData.expiryDays = Number(expiryDays);

    if (req.files?.pdf) {
      updateData.pdfUrl = `/uploads/pdfs/${req.files.pdf[0].filename}`;
    }
    if (req.files?.qr) {
      updateData.qrImage = `/uploads/images/${req.files.qr[0].filename}`;
    }

    const material = await Material.findByIdAndUpdate(admin.material, updateData, { new: true });

    res.json({ message: "Material updated", material });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

/**
 * Get material (for users to view after payment)
 */
exports.getMaterial = async (req, res) => {
  try {
    const material = await Material.findById(req.params.id);
    if (!material) {
      return res.status(404).json({ message: "Material not found" });
    }
    res.json({ material });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

/**
 * Get the current admin's material
 */
exports.getMyMaterial = async (req, res) => {
  try {
    const admin = await Admin.findById(req.user.id).populate("material");
    if (!admin || !admin.material) {
      return res.status(404).json({ message: "No material uploaded yet" });
    }
    res.json({ material: admin.material });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

/**
 * Get all materials (for users to browse)
 */
exports.getAllMaterials = async (req, res) => {
  try {
    const materials = await Material.find().sort({ createdAt: -1 });
    res.json({ materials });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
