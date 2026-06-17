const mongoose = require("mongoose");

const adminSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true
    },
    phone: {
      type: String,
      required: true
    },
    password: {
      type: String,
      required: true
    },
    phonePeNumber: String,
    qrCodeImage: String,
    material: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Material"
    },
    totalSales: {
      type: Number,
      default: 0
    },
    role: {
      type: String,
      default: "admin"
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model("Admin", adminSchema);