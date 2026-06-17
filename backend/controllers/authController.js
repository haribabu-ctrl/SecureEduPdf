const Admin = require("../models/Admin");
const User = require("../models/User");
const OtpVerification = require("../models/OtpVerification");
const otpService = require("../services/otpService");
const generateToken = require("../utils/generateToken");
const { hashPassword, comparePassword } = require("../utils/hashPassword");

/* ---------------- ADMIN REGISTER ---------------- */
exports.registerAdmin = async (req, res) => {
  try {
    const { name, email, phone, password } = req.body;

    const exists = await Admin.findOne({ email });

    if (exists)
      return res.status(400).json({ message: "Admin already exists" });

    const hashed = await hashPassword(password);

    const admin = await Admin.create({
      name,
      email,
      phone,
      password: hashed
    });

    res.json({
      token: generateToken(admin._id, admin.role),
      role: admin.role
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

/* ---------------- USER REGISTER ---------------- */
exports.registerUser = async (req, res) => {
  try {
    const { name, email, phone, password } = req.body;

    // Sanitize phone number (remove spaces, hyphens, brackets)
    const cleanPhone = phone ? phone.replace(/[\s\-\(\)]/g, "") : undefined;

    // Build a dynamic lookup query to prevent undefined fields matching other users
    const query = cleanPhone ? { $or: [{ email }, { phone: cleanPhone }] } : { email };
    const exists = await User.findOne(query);

    if (exists)
      return res.status(400).json({ message: "User already exists" });

    const hashed = await hashPassword(password);

    const user = await User.create({
      name,
      email,
      phone: cleanPhone,
      password: hashed
    });

    // Automatically generate and send OTP for email verification upon registration
    try {
      await OtpVerification.deleteMany({ email: email.toLowerCase() });
      const otp = otpService.generateOTP();
      const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes expiry

      await OtpVerification.create({
        email: email.toLowerCase(),
        otp,
        expiresAt
      });

      await otpService.sendOTPEmail(email, otp);
      console.log(`📨 Registration Email OTP initiated for ${email}`);
    } catch (otpErr) {
      console.error("⚠️ Failed to generate/send Email OTP during registration:", otpErr);
    }

    // Automatically generate and send OTP for phone verification if phone number is provided
    if (cleanPhone) {
      try {
        await OtpVerification.deleteMany({ phone: cleanPhone });
        const phoneOtp = otpService.generateOTP();
        const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

        await OtpVerification.create({
          phone: cleanPhone,
          otp: phoneOtp,
          expiresAt
        });

        await otpService.sendOTPSMS(cleanPhone, phoneOtp);
        console.log(`📱 Registration Phone OTP initiated for ${cleanPhone}`);
      } catch (phoneOtpErr) {
        console.error("⚠️ Failed to generate/send Phone OTP during registration:", phoneOtpErr);
      }
    }

    res.json({
      token: generateToken(user._id, user.role),
      role: user.role,
      message: "Registration successful. An OTP has been sent to your email for verification."
    });

  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

/* ---------------- LOGIN (ADMIN + USER) ---------------- */
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    let account =
      await Admin.findOne({ email }) ||
      await User.findOne({ email });

    if (!account)
      return res.status(400).json({ message: "Invalid Credentials" });

    // Enforce email verification for standard users before allowing login
    if (account.role === "user" && !account.emailVerified) {
      return res.status(400).json({
        message: "Please verify your email before logging in.",
        emailVerified: false
      });
    }

    const match = await comparePassword(password, account.password);

    if (!match)
      return res.status(400).json({ message: "Invalid Credentials" });

    res.json({
      token: generateToken(account._id, account.role),
      role: account.role
    });

  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};