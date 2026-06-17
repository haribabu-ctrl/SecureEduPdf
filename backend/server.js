require("dotenv").config();

const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");
const path = require("path");

const connectDB = require("./config/db");

const app = express();

/* ---------------- MIDDLEWARE ---------------- */
const allowedOrigins = process.env.ALLOWED_ORIGINS
  ? process.env.ALLOWED_ORIGINS.split(',')
  : ['http://localhost:3000', 'http://localhost:8080', 'http://localhost:5000'];
app.use(cors({
  origin: allowedOrigins,
  credentials: true,
}));
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ extended: true, limit: "50mb" }));
app.use(helmet({ crossOriginResourcePolicy: false }));
app.use(morgan("dev"));

// Serve uploaded files statically
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

/* ---------------- DATABASE ---------------- */
connectDB();

/* ---------------- ROUTES ---------------- */
app.get("/", (req, res) => {
  res.json({ message: "Secure Edu Platform API Running" });
});

const authRoutes = require("./routes/authRoutes");
const otpRoutes = require("./routes/otpRoutes");
const materialRoutes = require("./routes/materialRoutes");
const paymentRoutes = require("./routes/paymentRoutes");
const chatRoutes = require("./routes/chatRoutes");
const adminRoutes = require("./routes/adminRoutes");

app.use("/api/auth", authRoutes);
app.use("/api", otpRoutes);
app.use("/api", materialRoutes);
app.use("/api", paymentRoutes);
app.use("/api", chatRoutes);
app.use("/api", adminRoutes);

/* Global Error Handler */
const errorHandler = require("./middleware/errorMiddleware");
app.use(errorHandler);

/* ---------------- SERVER ---------------- */
const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});