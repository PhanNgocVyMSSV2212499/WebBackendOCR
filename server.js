const express = require("express");
const path = require("path");
const cors = require("cors");
const multer = require("multer");
require("dotenv").config();

const app = express();

// ==================== MULTER CONFIG FOR IMAGE UPLOAD ====================

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, "public/uploads/"); // Save to public/uploads/
  },
  filename: function (req, file, cb) {
    // Generate unique filename: timestamp + random + extension
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    cb(
      null,
      file.fieldname + "-" + uniqueSuffix + path.extname(file.originalname)
    );
  },
});

// Filter: only allow images
const fileFilter = (req, file, cb) => {
  if (file.mimetype.startsWith("image/")) {
    cb(null, true);
  } else {
    cb(new Error("Only image files are allowed!"), false);
  }
};

const upload = multer({
  storage: storage,
  fileFilter: fileFilter,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit
  },
});

// ==================== MIDDLEWARE ====================

// Enable CORS for React frontend
app.use(
  cors({
    origin: [
      "http://localhost:3000", // HTML frontend (current)
      "http://localhost:3001", // React frontend (future)
      "http://localhost:5173", // Vite dev server
      "http://localhost:5174", // Vite dev server (alternate)
    ],
    credentials: true,
    methods: ["GET", "POST", "PUT", "DELETE"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

// ==================== ROUTES ====================

// Import routes
const authRoutes = require("./routes/authRoutes");
const bookRoutes = require("./routes/bookRoutes");
const profileRoutes = require("./routes/profileRoutes");
const ocrRoutes = require("./routes/ocrRoutes");
const userRoutes = require("./routes/userRoutes");

// Auth routes (login, register, logout, me)
app.use("/api/auth", authRoutes);

// Book routes (CRUD books, approval)
app.use("/api/books", bookRoutes);

// Profile routes (stats, update, change password)
app.use("/api/profile", profileRoutes);

// OCR routes (process images)
app.use("/ocr", ocrRoutes);

// User management routes (Admin only)
const { authenticateToken } = require("./middleware/auth");
app.use("/api/admin/users", authenticateToken, userRoutes);

// ==================== IMAGE UPLOAD ENDPOINT ====================

// Upload single image
app.post(
  "/upload",
  authenticateToken,
  upload.single("coverImage"),
  (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ 
          success: false,
          message: "No file uploaded" 
        });
      }

      // Return URL of uploaded file
      const fileUrl = `/uploads/${req.file.filename}`;
      res.json({
        success: true,
        message: "Image uploaded successfully",
        fileUrl: fileUrl,
        originalName: req.file.originalname,
        size: req.file.size,
      });
    } catch (error) {
      console.error("Upload error:", error);
      res.status(500).json({ 
        success: false,
        message: "Error uploading file" 
      });
    }
  }
);

// ==================== FRONTEND ROUTES ====================

// Trang mặc định: redirect to login
app.get("/", (req, res) => {
  res.redirect("/login.html");
});

// Serve HTML pages
app.get("/login.html", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "login.html"));
});

app.get("/dashboard.html", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "dashboard.html"));
});

app.get("/profile.html", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "profile.html"));
});

app.get("/user-management.html", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "user-management.html"));
});

// ==================== ERROR HANDLING ====================

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: "Route not found",
  });
});

// Error handler
app.use((err, req, res, next) => {
  console.error("Error:", err);
  res.status(500).json({
    success: false,
    error: err.message || "Internal server error",
  });
});

// ==================== START SERVER ====================

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`📚 API Documentation: http://localhost:${PORT}/api`);
  console.log(`🌐 Frontend: http://localhost:${PORT}/login.html`);
});
