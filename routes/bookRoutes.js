const express = require("express");
const router = express.Router();
const bookController = require("../controllers/bookController");
const { authenticateToken } = require("../middleware/auth");
const {
  requireAuth,
  requireBookModifyPermission,
  requireBookCreatePermission,
  requireAdmin,
} = require("../middleware/checkRole");

// Public/User routes
router.get("/", authenticateToken, requireAuth, bookController.getAllBooks);
router.get("/:id", authenticateToken, requireAuth, bookController.getBookById);
router.post(
  "/",
  authenticateToken,
  requireBookCreatePermission,
  bookController.createBook
);

// Admin routes
router.put(
  "/:id",
  authenticateToken,
  requireBookModifyPermission,
  bookController.updateBook
);
router.delete(
  "/:id",
  authenticateToken,
  requireBookModifyPermission,
  bookController.deleteBook
);

// Approval routes (Admin only)
router.put(
  "/:id/approve",
  authenticateToken,
  requireAdmin,
  bookController.approveBook
);
router.put(
  "/:id/reject",
  authenticateToken,
  requireAdmin,
  bookController.rejectBook
);

module.exports = router;
