const express = require("express");
const otpController = require("../controllers/otpController");
const { sendOTP, verifyOTP, sendPhoneOTP, verifyPhoneOTP } = otpController;

const router = express.Router();

/**
 * Email OTP Endpoints
 * - POST /api/otp/email/send  OR  POST /api/otp.email/send
 * - POST /api/otp/email/verify  OR  POST /api/otp.email/verify
 */
router.post(["/otp/email/send", "/otp.email/send"], sendOTP);
router.post(["/otp/email/verify", "/otp.email/verify"], verifyOTP);

/**
 * Phone OTP Endpoints
 * - POST /api/otp/phone/send  OR  POST /api/otp.phone/send
 * - POST /api/otp/phone/verify  OR  POST /api/otp.phone/verify
 */
router.post(["/otp/phone/send", "/otp.phone/send"], sendPhoneOTP);
router.post(["/otp/phone/verify", "/otp.phone/verify"], verifyPhoneOTP);

module.exports = router;
