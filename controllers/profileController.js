const { poolPromise, sql } = require("../db");
const bcrypt = require("bcrypt");

/**
 * Get user profile stats
 * GET /api/profile/stats
 */
exports.getStats = async (req, res) => {
  try {
    const pool = await poolPromise;

    const result = await pool
      .request()
      .input("userId", sql.UniqueIdentifier, req.user.id)
      .query(`
        SELECT 
          COUNT(*) as total,
          SUM(CASE WHEN approval_status = 'approved' THEN 1 ELSE 0 END) as approved,
          SUM(CASE WHEN approval_status = 'pending' THEN 1 ELSE 0 END) as pending
        FROM books 
        WHERE created_by = @userId
      `);

    res.json({
      success: true,
      total: result.recordset[0].total,
      approved: result.recordset[0].approved,
      pending: result.recordset[0].pending,
    });
  } catch (err) {
    console.error("Get stats error:", err);
    res.status(500).json({
      success: false,
      error: "Lỗi khi lấy thống kê",
    });
  }
};

/**
 * Update user profile
 * PUT /api/profile/update
 */
exports.updateProfile = async (req, res) => {
  const { name, phone, address } = req.body;

  if (!name || name.trim() === "") {
    return res.status(400).json({
      success: false,
      error: "Tên không được để trống",
    });
  }

  try {
    const pool = await poolPromise;

    await pool
      .request()
      .input("userId", sql.UniqueIdentifier, req.user.id)
      .input("name", sql.NVarChar, name.trim())
      .input("phone", sql.NVarChar, phone?.trim() || null)
      .input("address", sql.NVarChar, address?.trim() || null)
      .query(`
        UPDATE users 
        SET name = @name, 
            phone = @phone, 
            address = @address,
            updated_at = GETDATE()
        WHERE id = @userId
      `);

    res.json({
      success: true,
      message: "Cập nhật thông tin thành công",
    });
  } catch (err) {
    console.error("Update profile error:", err);
    res.status(500).json({
      success: false,
      error: "Lỗi khi cập nhật thông tin",
    });
  }
};

/**
 * Change user password
 * PUT /api/profile/change-password
 */
exports.changePassword = async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  if (!currentPassword || !newPassword) {
    return res.status(400).json({
      success: false,
      error: "Vui lòng nhập đầy đủ thông tin",
    });
  }

  if (newPassword.length < 6) {
    return res.status(400).json({
      success: false,
      error: "Mật khẩu mới phải có ít nhất 6 ký tự",
    });
  }

  try {
    const pool = await poolPromise;

    // Get current user
    const result = await pool
      .request()
      .input("userId", sql.UniqueIdentifier, req.user.id)
      .query("SELECT password_hash FROM users WHERE id = @userId");

    if (result.recordset.length === 0) {
      return res.status(404).json({
        success: false,
        error: "Không tìm thấy người dùng",
      });
    }

    // Verify current password
    const isMatch = await bcrypt.compare(
      currentPassword,
      result.recordset[0].password_hash
    );

    if (!isMatch) {
      return res.status(401).json({
        success: false,
        error: "Mật khẩu hiện tại không đúng",
      });
    }

    // Hash new password
    const newPasswordHash = await bcrypt.hash(newPassword, 10);

    // Update password
    await pool
      .request()
      .input("userId", sql.UniqueIdentifier, req.user.id)
      .input("passwordHash", sql.NVarChar, newPasswordHash)
      .query(`
        UPDATE users 
        SET password_hash = @passwordHash,
            updated_at = GETDATE()
        WHERE id = @userId
      `);

    res.json({
      success: true,
      message: "Đổi mật khẩu thành công",
    });
  } catch (err) {
    console.error("Change password error:", err);
    res.status(500).json({
      success: false,
      error: "Lỗi khi đổi mật khẩu",
    });
  }
};
