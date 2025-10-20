const sql = require("mssql");
require("dotenv").config();

const config = {
  server: process.env.DB_SERVER,
  database: process.env.DB_DATABASE,
  port: parseInt(process.env.DB_PORT),
  options: {
    encrypt: false, // để true nếu dùng Azure
    trustServerCertificate: true,
    enableArithAbort: true,
    useUTC: false,
  },
  // Thêm charset để xử lý tiếng Việt
  charset: "UTF-8",
};

// Nếu dùng Windows Authentication
if (process.env.DB_TRUSTED === "true") {
  config.authentication = {
    type: "ntlm",
    options: {
      domain: process.env.USERDOMAIN, // domain Windows, hoặc để trống nếu local
      userName: process.env.USERNAME, // tự lấy user đang đăng nhập Windows
      password: process.env.USERPASSWORD || "", // không cần nếu dùng tài khoản hiện tại
    },
  };
} else {
  config.user = process.env.DB_USER;
  config.password = process.env.DB_PASSWORD;
}

const poolPromise = new sql.ConnectionPool(config)
  .connect()
  .then((pool) => {
    console.log("✅ Connected to SQL Server");
    return pool;
  })
  .catch((err) => {
    console.error("❌ Database connection failed!", err);
    process.exit(1);
  });

module.exports = {
  sql,
  poolPromise,
};
