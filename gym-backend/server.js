const express = require("express");
const dotenv = require("dotenv");
const cors = require("cors");
const helmet = require("helmet");
const connectDB = require("./config/db");

// Load env variables
dotenv.config();

// Connect Database
connectDB();

const app = express();

/* ======================
   SECURITY HEADERS
====================== */
app.use(helmet());

/* ======================
   CORS CONFIG
====================== */
const defaultOrigins = [
  "https://gym-management-3-nbyv.onrender.com",
  "http://localhost:5173",
  "http://127.0.0.1:5173",
  "http://localhost:5174",
];

const extraOrigins = (process.env.CORS_ORIGINS || "")
  .split(",")
  .map((o) => o.trim())
  .filter(Boolean);

const allowedOrigins = Array.from(new Set([...defaultOrigins, ...extraOrigins]));

app.use(
  cors({
    origin: allowedOrigins,
    credentials: true,
  })
);

/* ======================
   BODY PARSER
====================== */
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: false }));

/* ======================
   ROUTES
====================== */

// Auth Routes
app.use("/api/v1/auth", require("./routes/authRoutes"));

// User Profile Routes
app.use("/api/v1/users", require("./routes/userRoutes"));

// Payment & Subscription Routes
app.use("/api/v1/payments", require("./routes/paymentRoutes"));

// Admin & Operations Routes
app.use("/api/v1/admin", require("./routes/adminRoutes"));
app.use("/api/v1/leads", require("./routes/leadRoutes"));
app.use("/api/v1/members", require("./routes/memberRoutes"));
app.use("/api/v1/trainers", require("./routes/trainerRoutes"));
app.use("/api/v1/finance", require("./routes/financeRoutes"));
app.use("/api/v1/equipment", require("./routes/equipmentRoutes"));

// Engagement & Community Routes
app.use("/api/v1/attendance", require("./routes/attendanceRoutes"));
app.use("/api/v1/fitness", require("./routes/fitnessRoutes"));
app.use("/api/v1/classes", require("./routes/classRoutes"));
app.use("/api/v1/posts", require("./routes/postRoutes"));

/* ======================
   HEALTH CHECK
====================== */
app.get("/", (req, res) => {
  res.status(200).send("🚀 IronForge Gym API Running");
});

/* ======================
   404 FALLBACK
====================== */
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "API route not found",
  });
});

/* ======================
   GLOBAL ERROR HANDLER
====================== */
app.use((err, req, res, next) => {
  console.error("Unhandled Server Error:", err.message);
  res.status(err.status || 500).json({
    success: false,
    message:
      process.env.NODE_ENV === "production"
        ? "Internal server error"
        : err.message || "Internal server error",
  });
});

/* ======================
   SERVER
====================== */
const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`🔥 Server running on port ${PORT}`);
});
