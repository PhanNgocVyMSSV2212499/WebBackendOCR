const express = require("express");
const router = express.Router();
const multer = require("multer");
const ocrController = require("../moduleOCR/ocrController");
const { authenticateToken } = require("../middleware/auth");

// Multer storage config
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, "public/uploads/");
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    const ext = file.originalname.split(".").pop();
    cb(null, file.fieldname + "-" + uniqueSuffix + "." + ext);
  },
});

const fileFilter = (req, file, cb) => {
  if (file.mimetype.startsWith("image/")) {
    cb(null, true);
  } else {
    cb(new Error("Chỉ chấp nhận file ảnh!"), false);
  }
};

const upload = multer({
  storage: storage,
  fileFilter: fileFilter,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
});

// OCR routes
router.get("/status", authenticateToken, (req, res) => {
  ocrController.checkStatus(req, res);
});

router.post("/easyocr", authenticateToken, (req, res) => {
  ocrController.processEasyOCR(req, res);
});

router.post("/process-upload", upload.single("coverImage"), (req, res) => {
  ocrController.processUploadedFile(req, res);
});

module.exports = router;
