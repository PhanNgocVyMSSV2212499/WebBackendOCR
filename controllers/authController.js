const { poolPromise, sql } = require("../db");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");

const JWT_SECRET = process.env.JWT_SECRET || "your-secret-key-here";

/**
 * Login user
 * POST /api/auth/login
 */
exports.login = async (req, res) => {
  const { username, password } = req.body;

  try {
    const pool = await poolPromise;

    // Tìm user theo email và join với roles table
    const result = await pool
      .request()
      .input("email", sql.NVarChar, username)
      .query(`
        SELECT u.*, r.name as role_name, r.permissions 
        FROM Users u
        INNER JOIN roles r ON u.role_id = r.id
        WHERE u.email = @email
      `);

    if (result.recordset.length === 0) {
      return res.status(401).json({
        success: false,
        error: "Email hoặc mật khẩu không đúng",
      });
    }

    const user = result.recordset[0];

    // Kiểm tra password với bcrypt
    const isMatch = await bcrypt.compare(password, user.password_hash);

    if (!isMatch) {
      return res.status(401).json({
        success: false,
        error: "Email hoặc mật khẩu không đúng",
      });
    }

    // Tạo JWT token
    const token = jwt.sign(
      {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role_name,
        role_id: user.role_id,
        permissions: user.permissions,
      },
      JWT_SECRET,
      { expiresIn: "24h" }
    );

    res.json({
      success: true,
      token: token,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role_name,
        permissions: JSON.parse(user.permissions || "{}"),
      },
    });
  } catch (err) {
    console.error("Login error:", err);
    res.status(500).json({
      success: false,
      error: "Lỗi server",
    });
  }
};

/**
 * Register new user
 * POST /api/auth/register
 */
exports.register = async (req, res) => {
  const { name, email, password } = req.body;

  if (!name || !email || !password) {
    return res.status(400).json({
      success: false,
      error: "Vui lòng điền đầy đủ thông tin",
    });
  }

  try {
    const pool = await poolPromise;

    // Kiểm tra email đã tồn tại
    const existingUser = await pool
      .request()
      .input("email", sql.NVarChar, email)
      .query("SELECT * FROM Users WHERE email = @email");

    if (existingUser.recordset.length > 0) {
      return res.status(409).json({
        success: false,
        error: "Email đã được sử dụng",
      });
    }

    // Lấy role_id cho role 'user' (default role)
    const roleResult = await pool
      .request()
      .query("SELECT id FROM roles WHERE name = 'user'");

    if (roleResult.recordset.length === 0) {
      return res.status(500).json({
        success: false,
        error: "Lỗi cấu hình hệ thống (không tìm thấy role mặc định)",
      });
    }

    const userRoleId = roleResult.recordset[0].id;

    // Mã hóa mật khẩu
    const hashedPassword = await bcrypt.hash(password, 10);

    // Thêm user mới
    await pool
      .request()
      .input("email", sql.NVarChar, email)
      .input("name", sql.NVarChar, name)
      .input("password_hash", sql.NVarChar, hashedPassword)
      .input("role_id", sql.UniqueIdentifier, userRoleId)
      .query(`
        INSERT INTO Users (email, name, password_hash, role_id)
        VALUES (@email, @name, @password_hash, @role_id)
      `);

    res.json({
      success: true,
      message: "Đăng ký thành công! Bạn có thể đăng nhập ngay bây giờ.",
    });
  } catch (err) {
    console.error("Register error:", err);
    res.status(500).json({
      success: false,
      error: "Lỗi server khi đăng ký",
    });
  }
};

/**
 * Get current user info
 * GET /api/auth/me
 */
exports.getMe = async (req, res) => {
  try {
    const pool = await poolPromise;
    const result = await pool
      .request()
      .input("email", sql.NVarChar, req.user.email)
      .query(`
        SELECT u.id, u.email, u.name, u.created_at, r.name as role_name, r.permissions
        FROM Users u
        INNER JOIN roles r ON u.role_id = r.id
        WHERE u.email = @email
      `);

    if (result.recordset.length === 0) {
      return res.status(404).json({
        success: false,
        error: "User not found",
      });
    }

    const user = result.recordset[0];

    res.json({
      success: true,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role_name,
        permissions: JSON.parse(user.permissions || "{}"),
        created_at: user.created_at,
      },
    });
  } catch (err) {
    console.error("Get user error:", err);
    res.status(500).json({
      success: false,
      error: "Lỗi khi lấy thông tin user",
    });
  }
};

/**
 * Logout user (client-side only - remove token)
 * POST /api/auth/logout
 */
exports.logout = async (req, res) => {
  // JWT stateless, logout chỉ cần client xóa token
  res.json({
    success: true,
    message: "Đăng xuất thành công",
  });
};
