const Admin = require("../models/Admin");
const User = require("../models/User");
const Material = require("../models/Material");
const Payment = require("../models/Payment");

/**
 * Admin: Get profile with stats
 */
exports.getProfile = async (req, res) => {
  try {
    const admin = await Admin.findById(req.user.id)
      .select("-password")
      .populate("material");

    if (!admin) {
      return res.status(404).json({ message: "Admin not found" });
    }

    // Count members who purchased
    const memberCount = await User.countDocuments({
      purchasedMaterial: admin.material?._id,
      paymentStatus: "verified",
    });

    res.json({
      admin,
      memberCount,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

/**
 * Admin: Get dashboard overview
 */
exports.getDashboard = async (req, res) => {
  try {
    const adminId = req.user.id;
    const admin = await Admin.findById(adminId).populate("material");

    if (!admin) {
      return res.status(404).json({ message: "Admin not found" });
    }

    const materialId = admin.material?._id;

    let stats = {
      totalMembers: 0,
      pendingPayments: 0,
      verifiedPayments: 0,
      rejectedPayments: 0,
      totalRevenue: 0,
      dailySales: [],
    };

    if (materialId) {
      stats.totalMembers = await User.countDocuments({
        purchasedMaterial: materialId,
        paymentStatus: "verified",
      });

      stats.pendingPayments = await Payment.countDocuments({
        material: materialId,
        verified: false,
        rejected: false,
      });

      stats.verifiedPayments = await Payment.countDocuments({
        material: materialId,
        verified: true,
      });

      stats.rejectedPayments = await Payment.countDocuments({
        material: materialId,
        rejected: true,
      });

      stats.totalRevenue = stats.verifiedPayments * (admin.material?.price || 0);

      // Daily sales for last 30 days
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

      stats.dailySales = await Payment.aggregate([
        {
          $match: {
            material: materialId,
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
    }

    res.json({
      admin: {
        name: admin.name,
        email: admin.email,
        phone: admin.phone,
        totalSales: admin.totalSales,
      },
      material: admin.material || null,
      stats,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

/**
 * Admin: Update profile
 */
exports.updateProfile = async (req, res) => {
  try {
    const { name, phonePeNumber } = req.body;
    const updateData = {};
    if (name) updateData.name = name;
    if (phonePeNumber) updateData.phonePeNumber = phonePeNumber;

    const admin = await Admin.findByIdAndUpdate(req.user.id, updateData, {
      new: true,
    }).select("-password");

    res.json({ message: "Profile updated", admin });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
