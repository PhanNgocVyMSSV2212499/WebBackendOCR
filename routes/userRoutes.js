/**
 * User Management Routes - Chỉ dành cho Admin
 */

const express = require("express");
const router = express.Router();
const { poolPromise, sql } = require("../db");
const { requireAdmin } = require("../middleware/checkRole");
const bcrypt = require("bcrypt");

// Apply admin middleware to all routes in this router
router.use(requireAdmin);

// Get all users
router.get("/", async (req, res) => {
  try {
    const pool = await poolPromise;
    const result = await pool.request().query(`
      SELECT 
        u.id, 
        u.email, 
        u.name, 
        u.created_at,
        r.id as role_id,
        r.name as role_name,
        r.permissions
      FROM users u
      INNER JOIN roles r ON u.role_id = r.id
      ORDER BY u.created_at DESC
    `);

    res.json({
      success: true,
      users: result.recordset.map((user) => ({
        id: user.id,
        email: user.email,
        name: user.name,
        created_at: user.created_at,
        role_id: user.role_id,
        role: user.role_name,
        permissions: JSON.parse(user.permissions || "{}"),
      })),
    });
  } catch (err) {
    console.error("Get users error:", err);
    res.status(500).json({
      success: false,
      message: "Lỗi khi lấy danh sách user",
    });
  }
});

// Get all available roles
router.get("/roles", async (req, res) => {
  try {
    const pool = await poolPromise;
    const result = await pool.request().query(`
      SELECT id, name, permissions
      FROM roles
      ORDER BY 
        CASE name
          WHEN 'admin' THEN 1
          WHEN 'editor' THEN 2
          WHEN 'user' THEN 3
          ELSE 4
        END
    `);

    res.json({
      success: true,
      roles: result.recordset.map((role) => ({
        id: role.id,
        name: role.name,
        permissions: JSON.parse(role.permissions || "{}"),
      })),
    });
  } catch (err) {
    console.error("Get roles error:", err);
    res.status(500).json({
      success: false,
      message: "Lỗi khi lấy danh sách role",
    });
  }
});

// Update user role
router.put("/:userId/role", async (req, res) => {
  const { userId } = req.params;
  const { roleId } = req.body;

  try {
    // Không cho phép admin thay đổi role của chính mình
    if (userId === req.user.id) {
      return res.status(400).json({
        success: false,
        message: "Không thể thay đổi role của chính mình",
      });
    }

    const pool = await poolPromise;

    // Kiểm tra role có tồn tại không
    const roleCheck = await pool
      .request()
      .input("roleId", sql.UniqueIdentifier, roleId)
      .query("SELECT id, name FROM roles WHERE id = @roleId");

    if (roleCheck.recordset.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Role không tồn tại",
      });
    }

    // Update user role
    await pool
      .request()
      .input("userId", sql.UniqueIdentifier, userId)
      .input("roleId", sql.UniqueIdentifier, roleId)
      .query("UPDATE users SET role_id = @roleId WHERE id = @userId");

    // Get updated user info
    const userResult = await pool
      .request()
      .input("userId", sql.UniqueIdentifier, userId).query(`
        SELECT u.email, u.name, r.name as role_name
        FROM users u
        INNER JOIN roles r ON u.role_id = r.id
        WHERE u.id = @userId
      `);

    res.json({
      success: true,
      message: `Đã cập nhật role thành công`,
      user: userResult.recordset[0],
    });
  } catch (err) {
    console.error("Update role error:", err);
    res.status(500).json({
      success: false,
      message: "Lỗi khi cập nhật role",
    });
  }
});

// Delete user
router.delete("/:userId", async (req, res) => {
  const { userId } = req.params;

  try {
    // Không cho phép admin xóa chính mình
    if (userId === req.user.id) {
      return res.status(400).json({
        success: false,
        message: "Không thể xóa tài khoản của chính mình",
      });
    }

    const pool = await poolPromise;

    // Kiểm tra user có tồn tại không
    const userCheck = await pool
      .request()
      .input("userId", sql.UniqueIdentifier, userId)
      .query("SELECT id, email FROM users WHERE id = @userId");

    if (userCheck.recordset.length === 0) {
      return res.status(404).json({
        success: false,
        message: "User không tồn tại",
      });
    }

    // Delete user (cascade sẽ tự động xóa books của user)
    await pool
      .request()
      .input("userId", sql.UniqueIdentifier, userId)
      .query("DELETE FROM users WHERE id = @userId");

    res.json({
      success: true,
      message: `Đã xóa user ${userCheck.recordset[0].email}`,
    });
  } catch (err) {
    console.error("Delete user error:", err);
    res.status(500).json({
      success: false,
      message: "Lỗi khi xóa user",
    });
  }
});

// Create new user (admin can create users)
router.post("/", async (req, res) => {
  const { email, name, password, roleId } = req.body;

  if (!email || !password || !name) {
    return res.status(400).json({
      success: false,
      message: "Email, tên và mật khẩu là bắt buộc",
    });
  }

  try {
    const pool = await poolPromise;

    // Kiểm tra email đã tồn tại chưa
    const existingUser = await pool
      .request()
      .input("email", sql.NVarChar, email)
      .query("SELECT id FROM users WHERE email = @email");

    if (existingUser.recordset.length > 0) {
      return res.status(400).json({
        success: false,
        message: "Email đã được sử dụng",
      });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Get role_id (default to 'user' if not specified)
    let finalRoleId = roleId;
    if (!finalRoleId) {
      const roleResult = await pool
        .request()
        .query("SELECT id FROM roles WHERE name = 'user'");
      finalRoleId = roleResult.recordset[0].id;
    }

    // Insert user
    await pool
      .request()
      .input("email", sql.NVarChar, email)
      .input("name", sql.NVarChar, name)
      .input("password_hash", sql.NVarChar, hashedPassword)
      .input("role_id", sql.UniqueIdentifier, finalRoleId).query(`
        INSERT INTO users (email, name, password_hash, role_id)
        VALUES (@email, @name, @password_hash, @role_id)
      `);

    res.json({
      success: true,
      message: `Đã tạo user ${email} thành công`,
    });
  } catch (err) {
    console.error("Create user error:", err);
    res.status(500).json({
      success: false,
      message: "Lỗi khi tạo user",
    });
  }
});

// Reset user password
router.put("/:userId/password", async (req, res) => {
  const { userId } = req.params;
  const { newPassword } = req.body;

  if (!newPassword || newPassword.length < 6) {
    return res.status(400).json({
      success: false,
      message: "Mật khẩu phải có ít nhất 6 ký tự",
    });
  }

  try {
    const pool = await poolPromise;

    // Hash new password
    const hashedPassword = await bcrypt.hash(newPassword, 10);

    // Update password
    const result = await pool
      .request()
      .input("userId", sql.UniqueIdentifier, userId)
      .input("password_hash", sql.NVarChar, hashedPassword).query(`
        UPDATE users 
        SET password_hash = @password_hash 
        WHERE id = @userId
      `);

    if (result.rowsAffected[0] === 0) {
      return res.status(404).json({
        success: false,
        message: "User không tồn tại",
      });
    }

    res.json({
      success: true,
      message: "Đã reset mật khẩu thành công",
    });
  } catch (err) {
    console.error("Reset password error:", err);
    res.status(500).json({
      success: false,
      message: "Lỗi khi reset mật khẩu",
    });
  }
});

module.exports = router;
