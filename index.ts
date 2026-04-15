import dotenv from "dotenv";
dotenv.config();

import cors from "cors";
import express from "express";
import mongoose from "mongoose";
import { connectDB } from "./config/database";
import { errorHandler } from "./middleware/error.middleware";
import authRoutes from "./routes/auth.routes";
import donationRoutes from "./routes/donation.routes";
import hospitalRoutes from "./routes/hospital.routes";
import notificationRoutes from "./routes/notification.routes";
import requestRoutes from "./routes/request.routes";
import userRoutes from "./routes/user.routes";

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Request logging
app.use((req, res, next) => {
  console.log(`📨 ${req.method} ${req.path}`);
  next();
});

// Health check
app.get("/health", (req, res) => {
  res.json({
    status: "OK",
    message: "Server is running!",
    timestamp: new Date().toISOString(),
    ip: req.ip,
    mongooseConnected: mongoose.connection.readyState === 1,
  });
});
app.get("/api", (req, res) => {
  res.json({
    message: "LifeSaver API is running",
    version: "1.0.0",
    status: "ok",
  });
});

// API Routes - ALL mounted with /api prefix
app.use("/api/auth", authRoutes); // /api/auth/login, /api/auth/register
app.use("/api/users", userRoutes); // /api/users/...
app.use("/api/donations", donationRoutes); // /api/donations/...
app.use("/api/requests", requestRoutes); // /api/requests/...
app.use("/api/notifications", notificationRoutes); // /api/notifications/...
app.use("/api/hospitals", hospitalRoutes); // /api/hospitals/auth/login, /api/hospitals/public

// Error handling middleware
app.use(errorHandler);

// 404 handler
app.use((req, res) => {
  console.log("❌ Route not found:", req.method, req.url);
  res.status(404).json({
    success: false,
    error: `Route ${req.method} ${req.url} not found`,
  });
});

// Database connection
const MONGODB_URI =
  process.env.MONGODB_URI || "mongodb://localhost:27017/lifesaver";

connectDB()
  .then(() => {
    console.log("✅ MongoDB connected successfully");
  })
  .catch((err) => {
    console.error("❌ MongoDB connection failed:", err);
    process.exit(1);
  });

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Server is running on port ${PORT}`);
});

export default app;
