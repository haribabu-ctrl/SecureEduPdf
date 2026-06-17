const mongoose = require("mongoose");

const paymentSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User"
    },

    material: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Material"
    },

    screenshotPath: String,

    screenshotHash: String,

    transactionId: String,

    verified: {
      type: Boolean,
      default: false
    },

    rejected: {
      type: Boolean,
      default: false
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model("Payment", paymentSchema);