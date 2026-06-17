const OtpVerification = require("../models/OtpVerification");
const User = require("../models/User");
const otpService = require("../services/otpService");

/**
 * Controller to send OTP to user's email
 */
exports.sendOTP = async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ message: "Email is required" });
    }

    // Basic email validation regex
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ message: "Invalid email format" });
    }

    // 1. Delete any existing OTP records for this email
    await OtpVerification.deleteMany({ email: email.toLowerCase() });

    // 2. Generate new OTP code
    const otp = otpService.generateOTP();

    // 3. Set expiry time (e.g. 10 minutes from now)
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

    // 4. Save new OTP to database
    await OtpVerification.create({
      email: email.toLowerCase(),
      otp,
      expiresAt
    });

    // 5. Send OTP via email
    const result = await otpService.sendOTPEmail(email, otp);

    return res.status(200).json({
      message: "OTP sent successfully",
      mode: result.mode,
      details: result.message
    });

  } catch (error) {
    console.error("Error in sendOTP controller:", error);
    return res.status(500).json({ message: error.message });
  }
};

/**
 * Controller to verify OTP
 */
exports.verifyOTP = async (req, res) => {
  try {
    const { email, otp } = req.body;

    if (!email || !otp) {
      return res.status(400).json({ message: "Email and OTP are required" });
    }

    // 1. Find standard unexpired OTP record matching email and otp
    const record = await OtpVerification.findOne({
      email: email.toLowerCase(),
      otp: otp.trim()
    });

    if (!record) {
      return res.status(400).json({ message: "Invalid or expired OTP" });
    }

    // 2. Double check expiration (just in case TTL index hasn't run yet)
    if (new Date() > record.expiresAt) {
      await OtpVerification.deleteMany({ email: email.toLowerCase() });
      return res.status(400).json({ message: "OTP has expired" });
    }

    // 3. Delete the OTP record so it can't be used again
    await OtpVerification.deleteOne({ _id: record._id });

    // 4. If a User exists with this email, set emailVerified = true
    const user = await User.findOne({ email: email.toLowerCase() });
    if (user) {
      user.emailVerified = true;
      await user.save();
      console.log(`✅ User email (${email}) verified successfully.`);
    }

    return res.status(200).json({
      message: "OTP verified successfully",
      emailVerified: true
    });

  } catch (error) {
    console.error("Error in verifyOTP controller:", error);
    return res.status(500).json({ message: error.message });
  }
};

/**
 * Controller to send OTP to user's phone number
 */
exports.sendPhoneOTP = async (req, res) => {
  try {
    const { phone } = req.body;

    if (!phone) {
      return res.status(400).json({ message: "Phone number is required" });
    }

    // Sanitize phone number (remove spaces, hyphens, brackets)
    const cleanPhone = phone.replace(/[\s\-\(\)]/g, "");

    // Basic phone validation (digits, optional leading +, length 7 to 15)
    const phoneRegex = /^\+?[0-9]{7,15}$/;
    if (!phoneRegex.test(cleanPhone)) {
      return res.status(400).json({ message: "Invalid phone number format" });
    }

    // 1. Delete any existing OTP records for this phone number
    await OtpVerification.deleteMany({ phone: cleanPhone });

    // 2. Generate new OTP code
    const otp = otpService.generateOTP();

    // 3. Set expiry time (10 minutes)
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

    // 4. Save new OTP to database
    await OtpVerification.create({
      phone: cleanPhone,
      otp,
      expiresAt
    });

    // 5. Send OTP via SMS
    const result = await otpService.sendOTPSMS(cleanPhone, otp);

    return res.status(200).json({
      message: "Phone OTP sent successfully",
      mode: result.mode,
      details: result.message
    });

  } catch (error) {
    console.error("Error in sendPhoneOTP controller:", error);
    return res.status(500).json({ message: error.message });
  }
};

/**
 * Controller to verify Phone OTP
 */
exports.verifyPhoneOTP = async (req, res) => {
  try {
    const { phone, otp } = req.body;

    if (!phone || !otp) {
      return res.status(400).json({ message: "Phone number and OTP are required" });
    }

    // Sanitize phone number (remove spaces, hyphens, brackets)
    const cleanPhone = phone.replace(/[\s\-\(\)]/g, "");

    // 1. Find standard unexpired OTP record matching phone and otp
    const record = await OtpVerification.findOne({
      phone: cleanPhone,
      otp: otp.trim()
    });

    if (!record) {
      return res.status(400).json({ message: "Invalid or expired OTP" });
    }

    // 2. Double check expiration
    if (new Date() > record.expiresAt) {
      await OtpVerification.deleteMany({ phone: cleanPhone });
      return res.status(400).json({ message: "OTP has expired" });
    }

    // 3. Delete the OTP record so it can't be used again
    await OtpVerification.deleteOne({ _id: record._id });

    // 4. If a User exists with this phone, set phoneVerified = true
    const user = await User.findOne({ phone: cleanPhone });
    if (user) {
      user.phoneVerified = true;
      await user.save();
      console.log(`✅ User phone (${cleanPhone}) verified successfully.`);
    }

    return res.status(200).json({
      message: "Phone OTP verified successfully",
      phoneVerified: true
    });

  } catch (error) {
    console.error("Error in verifyPhoneOTP controller:", error);
    return res.status(500).json({ message: error.message });
  }
};
