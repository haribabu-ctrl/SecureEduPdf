const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    name: String,

    email: {
      type: String,
      unique: true,
      lowercase: true,
      trim: true
    },

    phone: {
      type: String,
      unique: true,
      sparse: true
    },

    password: String,

    phoneVerified: {
      type: Boolean,
      default: false
    },

    emailVerified: {
      type: Boolean,
      default: false
    },

    purchasedMaterial: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Material"
    },

    paymentStatus: {
      type: String,
      enum: ["pending", "verified", "rejected"],
      default: "pending"
    },

    role: {
      type: String,
      default: "user"
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model("User", userSchema);
