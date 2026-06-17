require("dotenv").config();
const mongoose = require("mongoose");
const { spawn } = require("child_process");
const OtpVerification = require("./models/OtpVerification");
const User = require("./models/User");

const PORT = process.env.PORT || 5000;
const BASE_URL = `http://localhost:${PORT}`;

async function runTests() {
  console.log("🚀 Starting Integration Tests for OTP and User Verification flows...\n");

  // 1. Connect to MongoDB directly for database verification and cleanup
  console.log("Connecting to MongoDB...");
  await mongoose.connect(process.env.MONGO_URI);
  console.log("Connected to MongoDB successfully.\n");

  // Cleanup test user and OTPs
  console.log("Cleaning up old test data...");
  const testEmail = "testuser@example.com";
  const testPhone = "+19999999999";
  await User.deleteMany({ email: testEmail });
  await User.deleteMany({ phone: testPhone });
  await OtpVerification.deleteMany({ email: testEmail });
  await OtpVerification.deleteMany({ phone: testPhone });
  console.log("Cleanup complete.\n");

  // 2. Start the Express server as a child process
  console.log("Spawning server process...");
  const server = spawn("node", ["server.js"], {
    env: { ...process.env, PORT: PORT.toString() },
    stdio: "pipe"
  });

  let serverStarted = false;
  
  // Create a promise that resolves when the server logs the startup message
  const serverStartupPromise = new Promise((resolve, reject) => {
    server.stdout.on("data", (data) => {
      const output = data.toString();
      console.log(`[Server Stdout]: ${output.trim()}`);
      if (output.includes(`Server running on port ${PORT}`)) {
        serverStarted = true;
        resolve();
      }
    });

    server.stderr.on("data", (data) => {
      console.error(`[Server Stderr]: ${data.toString().trim()}`);
    });

    server.on("error", (err) => {
      reject(err);
    });

    server.on("exit", (code) => {
      if (!serverStarted) {
        reject(new Error(`Server exited prematurely with code ${code}`));
      }
    });
  });

  try {
    await serverStartupPromise;
    console.log("Server started successfully. Beginning HTTP verification requests...\n");

    // Test Case 1: Register User
    console.log("--- Test Case 1: Register User ---");
    const regRes = await fetch(`${BASE_URL}/api/auth/user/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "Test User",
        email: testEmail,
        phone: testPhone,
        password: "Password123"
      })
    });
    
    const regData = await regRes.json();
    console.log(`Register response status: ${regRes.status}`);
    console.log(`Register response body:`, regData);
    if (regRes.status !== 200) {
      throw new Error(`Registration failed with status ${regRes.status}`);
    }
    console.log("✅ Registration passed\n");

    // Test Case 2: Login failure before Email Verification
    console.log("--- Test Case 2: Login attempt before email verification ---");
    const loginFailRes = await fetch(`${BASE_URL}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: testEmail,
        password: "Password123"
      })
    });
    const loginFailData = await loginFailRes.json();
    console.log(`Login status (expected 400): ${loginFailRes.status}`);
    console.log(`Login response body:`, loginFailData);
    if (loginFailRes.status !== 400 || !loginFailData.message.includes("verify your email")) {
      throw new Error("Login did not block unverified email as expected.");
    }
    console.log("✅ Login blocked unverified user correctly\n");

    // Test Case 3: Email OTP Verification
    console.log("--- Test Case 3: Email OTP Verification ---");
    // Find the saved email OTP from DB
    const emailOtpDoc = await OtpVerification.findOne({ email: testEmail });
    if (!emailOtpDoc) {
      throw new Error("No Email OTP found in database for the registered user.");
    }
    console.log(`Found Email OTP in database: ${emailOtpDoc.otp}`);

    const verifyEmailRes = await fetch(`${BASE_URL}/api/otp/email/verify`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: testEmail,
        otp: emailOtpDoc.otp
      })
    });
    const verifyEmailData = await verifyEmailRes.json();
    console.log(`Verify Email response status: ${verifyEmailRes.status}`);
    console.log(`Verify Email response body:`, verifyEmailData);
    if (verifyEmailRes.status !== 200 || !verifyEmailData.emailVerified) {
      throw new Error("Email OTP verification failed.");
    }
    
    // Check user record
    const userAfterEmail = await User.findOne({ email: testEmail });
    console.log(`User emailVerified state in DB: ${userAfterEmail.emailVerified}`);
    if (!userAfterEmail.emailVerified) {
      throw new Error("User emailVerified was not set to true in database.");
    }
    console.log("✅ Email verification passed\n");

    // Test Case 4: Phone OTP Verification
    console.log("--- Test Case 4: Phone OTP Verification ---");
    // Find the saved phone OTP from DB
    const phoneOtpDoc = await OtpVerification.findOne({ phone: testPhone });
    if (!phoneOtpDoc) {
      throw new Error("No Phone OTP found in database for the registered user.");
    }
    console.log(`Found Phone OTP in database: ${phoneOtpDoc.otp}`);

    const verifyPhoneRes = await fetch(`${BASE_URL}/api/otp/phone/verify`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        phone: testPhone,
        otp: phoneOtpDoc.otp
      })
    });
    const verifyPhoneData = await verifyPhoneRes.json();
    console.log(`Verify Phone response status: ${verifyPhoneRes.status}`);
    console.log(`Verify Phone response body:`, verifyPhoneData);
    if (verifyPhoneRes.status !== 200 || !verifyPhoneData.phoneVerified) {
      throw new Error("Phone OTP verification failed.");
    }

    // Check user record
    const userAfterPhone = await User.findOne({ email: testEmail });
    console.log(`User phoneVerified state in DB: ${userAfterPhone.phoneVerified}`);
    if (!userAfterPhone.phoneVerified) {
      throw new Error("User phoneVerified was not set to true in database.");
    }
    console.log("✅ Phone verification passed\n");

    // Test Case 5: Successful Login after Email Verification
    console.log("--- Test Case 5: Login after verification ---");
    const loginSuccessRes = await fetch(`${BASE_URL}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: testEmail,
        password: "Password123"
      })
    });
    const loginSuccessData = await loginSuccessRes.json();
    console.log(`Login status (expected 200): ${loginSuccessRes.status}`);
    console.log(`Login response body:`, loginSuccessData);
    if (loginSuccessRes.status !== 200 || !loginSuccessData.token) {
      throw new Error("Login failed after successful email verification.");
    }
    console.log("✅ Login success passed\n");

    // Test Case 6: Standalone Email OTP Send and Verify
    console.log("--- Test Case 6: Standalone Email OTP Send and Verify ---");
    const sendStandaloneEmailRes = await fetch(`${BASE_URL}/api/otp/email/send`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: testEmail })
    });
    const sendStandaloneEmailData = await sendStandaloneEmailRes.json();
    console.log(`Send Email response status: ${sendStandaloneEmailRes.status}`);
    console.log(`Send Email response body:`, sendStandaloneEmailData);
    if (sendStandaloneEmailRes.status !== 200) {
      throw new Error("Standalone email OTP sending failed.");
    }

    const newEmailOtpDoc = await OtpVerification.findOne({ email: testEmail });
    if (!newEmailOtpDoc) {
      throw new Error("No standalone email OTP found in database.");
    }
    console.log(`Found Standalone Email OTP in database: ${newEmailOtpDoc.otp}`);

    const verifyStandaloneEmailRes = await fetch(`${BASE_URL}/api/otp/email/verify`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: testEmail,
        otp: newEmailOtpDoc.otp
      })
    });
    const verifyStandaloneEmailData = await verifyStandaloneEmailRes.json();
    console.log(`Verify Standalone Email response status: ${verifyStandaloneEmailRes.status}`);
    if (verifyStandaloneEmailRes.status !== 200) {
      throw new Error("Standalone email OTP verification failed.");
    }
    console.log("✅ Standalone Email OTP Send/Verify passed\n");

    // Test Case 7: Standalone Phone OTP Send and Verify
    console.log("--- Test Case 7: Standalone Phone OTP Send and Verify ---");
    const sendStandalonePhoneRes = await fetch(`${BASE_URL}/api/otp/phone/send`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ phone: testPhone })
    });
    const sendStandalonePhoneData = await sendStandalonePhoneRes.json();
    console.log(`Send Phone response status: ${sendStandalonePhoneRes.status}`);
    console.log(`Send Phone response body:`, sendStandalonePhoneData);
    if (sendStandalonePhoneRes.status !== 200) {
      throw new Error("Standalone phone OTP sending failed.");
    }

    const newPhoneOtpDoc = await OtpVerification.findOne({ phone: testPhone });
    if (!newPhoneOtpDoc) {
      throw new Error("No standalone phone OTP found in database.");
    }
    console.log(`Found Standalone Phone OTP in database: ${newPhoneOtpDoc.otp}`);

    const verifyStandalonePhoneRes = await fetch(`${BASE_URL}/api/otp/phone/verify`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        phone: testPhone,
        otp: newPhoneOtpDoc.otp
      })
    });
    const verifyStandalonePhoneData = await verifyStandalonePhoneRes.json();
    console.log(`Verify Standalone Phone response status: ${verifyStandalonePhoneRes.status}`);
    if (verifyStandalonePhoneRes.status !== 200) {
      throw new Error("Standalone phone OTP verification failed.");
    }
    console.log("✅ Standalone Phone OTP Send/Verify passed\n");

    console.log("⭐ ALL OTP AND VERIFICATION TESTS COMPLETED SUCCESSFULLY! ⭐");

  } catch (error) {
    console.error("❌ Test execution failed with error:", error);
    process.exitCode = 1;
  } finally {
    console.log("\nCleaning up database & terminating server...");
    try {
      await User.deleteMany({ email: testEmail });
      await User.deleteMany({ phone: testPhone });
      await OtpVerification.deleteMany({ email: testEmail });
      await OtpVerification.deleteMany({ phone: testPhone });
      console.log("Database cleaned up.");
    } catch (dbCleanupErr) {
      console.error("Error during DB cleanup:", dbCleanupErr);
    }
    
    await mongoose.connection.close();
    console.log("MongoDB connection closed.");
    
    server.kill();
    console.log("Server process terminated.");
  }
}

runTests();
