const nodemailer = require("nodemailer");
const otpGenerator = require("otp-generator");
const twilio = require("twilio");

/**
 * Generate a 6-digit numeric OTP.
 */
exports.generateOTP = () => {
  return otpGenerator.generate(6, {
    upperCaseAlphabets: false,
    specialChars: false,
    lowerCaseAlphabets: false,
    digits: true
  });
};

/**
 * Send an OTP to the given email address.
 * Gracefully logs to the console if SMTP settings are missing.
 */
exports.sendOTPEmail = async (email, otp) => {
  const host = process.env.EMAIL_HOST;
  const port = process.env.EMAIL_PORT;
  const user = process.env.EMAIL_USER;
  const pass = process.env.EMAIL_PASS ? process.env.EMAIL_PASS.replace(/\s+/g, "").trim() : "";

  // Check if SMTP is configured. If not, log to console as a fallback.
  if (!host || !port || !user || !pass) {
    console.log("\n==================================================");
    console.log("📨 [OTP Fallback Development Log]");
    console.log(`To:      ${email}`);
    console.log(`OTP:     ${otp}`);
    console.log("Reason:  SMTP variables (EMAIL_HOST, EMAIL_PORT, EMAIL_USER, EMAIL_PASS) not fully set in .env.");
    console.log("==================================================\n");
    return {
      success: true,
      mode: "fallback",
      message: `OTP logged to console. (OTP: ${otp})`
    };
  }

  // Create transporter
  const transporter = nodemailer.createTransport({
    host,
    port: parseInt(port),
    secure: parseInt(port) === 465, // true for 465, false for other ports
    auth: {
      user,
      pass
    }
  });

  // Setup email data
  const mailOptions = {
    from: `"Secure Edu Platform" <${user}>`,
    to: email,
    subject: "Your OTP Verification Code",
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e0e0e0; border-radius: 8px;">
        <h2 style="color: #4f46e5; text-align: center;">Secure Edu Platform</h2>
        <hr style="border: 0; border-top: 1px solid #e0e0e0; margin: 20px 0;" />
        <p>Hello,</p>
        <p>Thank you for choosing Secure Edu Platform. Use the following One-Time Password (OTP) to complete your verification request. This OTP is valid for 10 minutes.</p>
        <div style="background-color: #f3f4f6; padding: 15px; text-align: center; border-radius: 6px; font-size: 28px; font-weight: bold; letter-spacing: 5px; color: #111827; margin: 25px 0;">
          ${otp}
        </div>
        <p style="color: #6b7280; font-size: 14px;">If you did not request this code, please ignore this email or contact support if you have concerns.</p>
        <hr style="border: 0; border-top: 1px solid #e0e0e0; margin: 20px 0;" />
        <p style="text-align: center; color: #9ca3af; font-size: 12px;">© ${new Date().getFullYear()} Secure Edu Platform. All rights reserved.</p>
      </div>
    `
  };

  // Send the email
  try {
    await transporter.sendMail(mailOptions);
    console.log(`✅ OTP Email successfully sent to ${email}`);
    return {
      success: true,
      mode: "email",
      message: "OTP sent to email successfully."
    };
  } catch (error) {
    console.error(`❌ Error sending OTP email to ${email}:`, error);
    // If real email sending fails, we can fall back to console to ensure smooth development
    console.log("\n⚠️ [OTP Fallback after Email Error]");
    console.log(`To:      ${email}`);
    console.log(`OTP:     ${otp}`);
    console.log("==================================================\n");
    return {
      success: true,
      mode: "fallback-on-error",
      message: `Failed to send email, but logged OTP in console for development. Error: ${error.message}`
    };
  }
};

/**
 * Send an OTP to the given phone number via SMS using Twilio.
 * Gracefully logs to the console if Twilio settings are missing.
 */
exports.sendOTPSMS = async (phone, otp) => {
  const accountSid = process.env.TWILIO_ACCOUNT_SID;
  const authToken = process.env.TWILIO_AUTH_TOKEN;
  const fromPhone = process.env.TWILIO_PHONE_NUMBER;

  // Check if Twilio is configured. If not, log to console as a fallback.
  if (!accountSid || !authToken || !fromPhone) {
    console.log("\n==================================================");
    console.log("📱 [OTP Fallback SMS Development Log]");
    console.log(`To:      ${phone}`);
    console.log(`OTP:     ${otp}`);
    console.log("Reason:  Twilio variables (TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_PHONE_NUMBER) not fully set in .env.");
    console.log("==================================================\n");
    return {
      success: true,
      mode: "fallback",
      message: `SMS OTP logged to console. (OTP: ${otp})`
    };
  }

  try {
    const client = twilio(accountSid, authToken);
    await client.messages.create({
      body: `Your Secure Edu Platform verification code is: ${otp}. Valid for 10 minutes.`,
      from: fromPhone,
      to: phone
    });

    console.log(`✅ OTP SMS successfully sent to ${phone}`);
    return {
      success: true,
      mode: "sms",
      message: "OTP sent to phone via SMS successfully."
    };
  } catch (error) {
    console.error(`❌ Error sending OTP SMS to ${phone}:`, error);
    console.log("\n⚠️ [OTP Fallback after SMS Error]");
    console.log(`To:      ${phone}`);
    console.log(`OTP:     ${otp}`);
    console.log("==================================================\n");
    return {
      success: true,
      mode: "fallback-on-error",
      message: `Failed to send SMS, but logged OTP in console for development. Error: ${error.message}`
    };
  }
};
