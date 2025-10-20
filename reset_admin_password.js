/**
 * Script để reset password admin
 * Chạy: node reset_admin_password.js
 */

const bcrypt = require("bcrypt");
const { poolPromise, sql } = require("./db");

async function resetAdminPassword() {
  try {
    const pool = await poolPromise;

    // Tạo password mới (admin123)
    const newPassword = "admin123";
    const hashedPassword = await bcrypt.hash(newPassword, 10);

    // Update password cho admin
    await pool
      .request()
      .input("email", sql.NVarChar, "admin@example.com")
      .input("password", sql.NVarChar, hashedPassword).query(`
        UPDATE users 
        SET password_hash = @password 
        WHERE email = @email
      `);

    console.log("✅ Password admin đã được reset!");
    console.log("📧 Email: admin@example.com");
    console.log("🔑 Password: admin123");

    process.exit(0);
  } catch (err) {
    console.error("❌ Lỗi:", err);
    process.exit(1);
  }
}

resetAdminPassword();
