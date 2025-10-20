const express = require("express");
const router = express.Router();
const profileController = require("../controllers/profileController");
const { authenticateToken } = require("../middleware/auth");

// All profile routes require authentication
router.get("/stats", authenticateToken, profileController.getStats);
router.put("/update", authenticateToken, profileController.updateProfile);
router.put(
  "/change-password",
  authenticateToken,
  profileController.changePassword
);

module.exports = router;
