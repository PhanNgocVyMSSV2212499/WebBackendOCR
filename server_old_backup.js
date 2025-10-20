const express = require("express");
const path = require("path"); // 👈 cần có
const multer = require("multer");
const cors = require("cors");
const { poolPromise, sql } = require("./db");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const ocrController = require("./moduleOCR/ocrController");
const bookHelpers = require("./bookHelpers");
const {
  requireAdmin,
  requireAuth,
  requireBookModifyPermission,
  requireBookCreatePermission,
} = require("./middleware/checkRole");

// Import routes
const userRoutes = require("./routes/userRoutes");

const app = express();

// Enable CORS for React app
app.use(
  cors({
    origin: "http://localhost:3001",
    credentials: true,
  })
);

app.use(express.json());

const JWT_SECRET = "mysecretkey";

// Cấu hình multer để lưu file upload
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, "public/uploads/"); // Thư mục lưu file
  },
  filename: function (req, file, cb) {
    // Tạo tên file unique: timestamp + random + extension
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    cb(
      null,
      file.fieldname + "-" + uniqueSuffix + path.extname(file.originalname)
    );
  },
});

// Filter chỉ cho phép ảnh
const fileFilter = (req, file, cb) => {
  if (file.mimetype.startsWith("image/")) {
    cb(null, true);
  } else {
    cb(new Error("Chỉ cho phép upload file ảnh!"), false);
  }
};

const upload = multer({
  storage: storage,
  fileFilter: fileFilter,
  limits: {
    fileSize: 10 * 1024 * 1024, // Giới hạn 10MB
  },
});

// Cho phép truy cập file tĩnh trong thư mục public
app.use(express.static(path.join(__dirname, "public")));

// Trang mặc định: redirect to login
app.get("/", (req, res) => {
  res.redirect("/login.html");
});

// Middleware xác thực JWT
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers["authorization"];
  const token = authHeader && authHeader.split(" ")[1];

  if (!token) {
    return res.status(401).json({ message: "Thiếu token xác thực" });
  }

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ message: "Token không hợp lệ" });
    }
    req.user = user;
    next();
  });
};

// ============= USER MANAGEMENT ROUTES (Admin only) =============
app.use("/api/admin/users", authenticateToken, userRoutes);

// ============= REACT AUTH API ROUTES =============
// API login cho React (hỗ trợ username hoặc email)
app.post("/api/auth/login", async (req, res) => {
  const { username, password } = req.body;

  try {
    const pool = await poolPromise;

    // Tìm user theo email và join với roles table
    const result = await pool.request().input("email", sql.NVarChar, username)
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
});

// API register cho React
app.post("/api/auth/register", async (req, res) => {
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
      .input("role_id", sql.UniqueIdentifier, userRoleId).query(`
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
});

// API get current user info
app.get("/api/auth/me", authenticateToken, async (req, res) => {
  try {
    const pool = await poolPromise;
    const result = await pool
      .request()
      .input("email", sql.NVarChar, req.user.email).query(`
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
      error: "Lỗi server",
    });
  }
});

// API logout
app.post("/api/auth/logout", (req, res) => {
  res.json({
    success: true,
    message: "Logged out successfully",
  });
});

// ============= END REACT AUTH API ROUTES =============

// ============= USER API ROUTES (xem và thêm) =============
// Get all books - User và Admin đều xem được
app.get("/api/books", authenticateToken, requireAuth, async (req, res) => {
  try {
    // Admin thấy tất cả sách (bao gồm pending), User chỉ thấy approved
    const books = await bookHelpers.getAllBooksWithAuthors(req.user.role);

    res.json({
      success: true,
      books: books,
      userRole: req.user.role, // Trả về role để frontend biết
    });
  } catch (err) {
    console.error("Get books error:", err);
    res.status(500).json({
      success: false,
      error: "Lỗi khi lấy danh sách sách",
    });
  }
});

// Add new book - User và Admin đều thêm được
app.post(
  "/api/books",
  authenticateToken,
  requireBookCreatePermission,
  async (req, res) => {
    const {
      title,
      authors,
      publisher,
      year_published,
      isbn,
      cover_front_url,
      cover_inner_url,
      cover_back_url,
      description,
      status,
    } = req.body;

    if (!title) {
      return res.status(400).json({
        success: false,
        error: "Tiêu đề là bắt buộc",
      });
    }

    try {
      const bookId = await bookHelpers.createBookWithAuthors(
        {
          title,
          authors: authors || [],
          publisher,
          year_published,
          isbn,
          cover_front_url,
          cover_inner_url,
          cover_back_url,
          description,
          status: status || "draft",
        },
        req.user.id,
        req.user.role
      );

      // Thông báo khác nhau cho Admin và User
      const message =
        req.user.role === "admin"
          ? "Thêm sách thành công"
          : "Thêm sách thành công. Sách đang chờ Admin phê duyệt.";

      res.json({
        success: true,
        message: message,
        bookId: bookId,
        approval_status: req.user.role === "admin" ? "approved" : "pending",
      });
    } catch (err) {
      console.error("Add book error:", err);
      res.status(500).json({
        success: false,
        error: "Lỗi khi thêm sách",
      });
    }
  }
);

// Admin: Get all books
app.get("/api/admin/books", authenticateToken, async (req, res) => {
  try {
    // Admin luôn thấy tất cả sách
    const books = await bookHelpers.getAllBooksWithAuthors("admin");

    res.json({
      success: true,
      books: books,
    });
  } catch (err) {
    console.error("Admin get books error:", err);
    res.status(500).json({
      success: false,
      error: "Lỗi khi lấy danh sách sách",
    });
  }
});

// ============= ADMIN API ROUTES (chỉ admin) =============
// Admin: Update book - CHỈ ADMIN
app.put(
  "/api/admin/books/:id",
  authenticateToken,
  requireBookModifyPermission,
  async (req, res) => {
    const { id } = req.params;
    const {
      title,
      authors,
      publisher,
      year_published,
      isbn,
      cover_front_url,
      cover_inner_url,
      cover_back_url,
      description,
      status,
    } = req.body;

    try {
      await bookHelpers.updateBookWithAuthors(id, {
        title,
        authors: authors || [],
        publisher,
        year_published,
        isbn,
        cover_front_url,
        cover_inner_url,
        cover_back_url,
        description,
        status: status || "draft",
      });

      res.json({
        success: true,
        message: "Cập nhật sách thành công",
      });
    } catch (err) {
      console.error("Update book error:", err);
      res.status(500).json({
        success: false,
        error: "Lỗi khi cập nhật sách",
      });
    }
  }
);

// Admin: Delete book - CHỈ ADMIN
app.delete(
  "/api/admin/books/:id",
  authenticateToken,
  requireBookModifyPermission,
  async (req, res) => {
    const { id } = req.params;

    try {
      const deleted = await bookHelpers.deleteBook(id);

      if (deleted) {
        res.json({
          success: true,
          message: "Xóa sách thành công",
        });
      } else {
        res.status(404).json({
          success: false,
          error: "Không tìm thấy sách",
        });
      }
    } catch (err) {
      console.error("Delete book error:", err);
      res.status(500).json({
        success: false,
        error: "Lỗi khi xóa sách",
      });
    }
  }
);

// Admin: Approve book - CHỈ ADMIN
app.put(
  "/api/admin/books/:id/approve",
  authenticateToken,
  requireAdmin,
  async (req, res) => {
    const { id } = req.params;

    try {
      const pool = await poolPromise;
      await pool
        .request()
        .input("bookId", sql.UniqueIdentifier, id)
        .input("approvedBy", sql.UniqueIdentifier, req.user.id)
        .input("approvedAt", sql.DateTime, new Date()).query(`
        UPDATE books 
        SET approval_status = 'approved',
            approved_by = @approvedBy,
            approved_at = @approvedAt
        WHERE id = @bookId
      `);

      res.json({
        success: true,
        message: "Đã phê duyệt sách",
      });
    } catch (err) {
      console.error("Approve book error:", err);
      res.status(500).json({
        success: false,
        error: "Lỗi khi phê duyệt sách",
      });
    }
  }
);

// Admin: Reject book - CHỈ ADMIN
app.put(
  "/api/admin/books/:id/reject",
  authenticateToken,
  requireAdmin,
  async (req, res) => {
    const { id } = req.params;
    const { reason } = req.body;

    try {
      const pool = await poolPromise;
      await pool
        .request()
        .input("bookId", sql.UniqueIdentifier, id)
        .input("approvedBy", sql.UniqueIdentifier, req.user.id)
        .input("approvedAt", sql.DateTime, new Date())
        .input("reason", sql.NVarChar, reason || "Không có lý do").query(`
        UPDATE books 
        SET approval_status = 'rejected',
            approved_by = @approvedBy,
            approved_at = @approvedAt,
            rejected_reason = @reason
        WHERE id = @bookId
      `);

      res.json({
        success: true,
        message: "Đã từ chối sách",
      });
    } catch (err) {
      console.error("Reject book error:", err);
      res.status(500).json({
        success: false,
        error: "Lỗi khi từ chối sách",
      });
    }
  }
);

// Admin: Get statistics - CHỈ ADMIN
app.get(
  "/api/admin/stats",
  authenticateToken,
  requireAdmin,
  async (req, res) => {
    try {
      const pool = await poolPromise;

      const bookCount = await pool
        .request()
        .query("SELECT COUNT(*) as count FROM books");
      const userCount = await pool
        .request()
        .query("SELECT COUNT(*) as count FROM users");

      res.json({
        success: true,
        stats: {
          totalBooks: bookCount.recordset[0].count,
          totalUsers: userCount.recordset[0].count,
        },
      });
    } catch (err) {
      console.error("Get stats error:", err);
      res.status(500).json({
        success: false,
        error: "Lỗi khi lấy thống kê",
      });
    }
  }
);

// ============= END REACT BOOKS API ROUTES =============

// API upload ảnh
app.post(
  "/upload",
  authenticateToken,
  upload.single("coverImage"),
  (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ message: "Không có file được upload" });
      }

      // Trả về URL của file đã upload
      const fileUrl = `/uploads/${req.file.filename}`;
      res.json({
        message: "Upload ảnh thành công",
        fileUrl: fileUrl,
        originalName: req.file.originalname,
        size: req.file.size,
      });
    } catch (error) {
      console.error("Upload error:", error);
      res.status(500).json({ message: "Lỗi khi upload file" });
    }
  }
);

// API login
app.post("/login", async (req, res) => {
  const { email, password } = req.body;
  try {
    const pool = await poolPromise;
    const result = await pool
      .request()
      .input("email", sql.NVarChar, email)
      .query("SELECT * FROM users WHERE email = @email");

    if (result.recordset.length === 0) {
      return res.status(401).json({ message: "Sai email hoặc mật khẩu" });
    }

    const user = result.recordset[0];

    // Nếu DB lưu plain text → so sánh trực tiếp, nếu lưu hash → dùng bcrypt
    const isMatch =
      password === user.password_hash ||
      (await bcrypt.compare(password, user.password_hash));

    if (!isMatch) {
      return res.status(401).json({ message: "Sai email hoặc mật khẩu" });
    }

    // Tạo JWT token
    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role_id },
      JWT_SECRET,
      { expiresIn: "1h" }
    );

    res.json({ message: "Đăng nhập thành công", token });
  } catch (err) {
    res.status(500).send(err.message);
  }
});

// API đăng ký
app.post("/register", async (req, res) => {
  const { email, password, name } = req.body;

  // Kiểm tra dữ liệu đầu vào
  if (!email || !password || !name) {
    return res.status(400).json({ message: "Vui lòng điền đầy đủ thông tin" });
  }

  try {
    const pool = await poolPromise;

    // Kiểm tra email đã tồn tại chưa
    const existingUser = await pool
      .request()
      .input("email", sql.NVarChar, email)
      .query("SELECT * FROM users WHERE email = @email");

    if (existingUser.recordset.length > 0) {
      return res.status(409).json({ message: "Email đã được sử dụng" });
    }

    // Mã hóa mật khẩu
    const hashedPassword = await bcrypt.hash(password, 10);

    // Lấy role_id cho 'guest' từ database (mặc định cho user mới)
    const roleResult = await pool
      .request()
      .query("SELECT id FROM roles WHERE name = 'guest'");

    const defaultRoleId =
      roleResult.recordset[0]?.id || "7091f914-f719-4369-9806-f4f28a52ed49"; // fallback to guest role

    // Thêm user mới vào database
    await pool
      .request()
      .input("email", sql.NVarChar, email)
      .input("password_hash", sql.NVarChar, hashedPassword)
      .input("name", sql.NVarChar, name)
      .input("role_id", sql.UniqueIdentifier, defaultRoleId).query(`
        INSERT INTO users (id, email, password_hash, name, role_id, created_at, updated_at)
        VALUES (NEWID(), @email, @password_hash, @name, @role_id, SYSDATETIME(), SYSDATETIME())
      `);

    res.json({
      message: "Đăng ký thành công! Bạn có thể đăng nhập ngay bây giờ.",
    });
  } catch (err) {
    console.error("Lỗi đăng ký:", err);
    res.status(500).json({ message: "Lỗi server khi đăng ký" });
  }
});

// API bảo vệ (yêu cầu token)
app.get("/profile", async (req, res) => {
  const authHeader = req.headers["authorization"];
  if (!authHeader) return res.status(401).json({ message: "Thiếu token" });

  const token = authHeader.split(" ")[1];
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    res.json({ message: "Xác thực thành công", user: decoded });
  } catch (err) {
    res.status(403).json({ message: "Token không hợp lệ" });
  }
});

// API lấy danh sách sách (yêu cầu authentication)
app.get("/books", authenticateToken, async (req, res) => {
  try {
    const pool = await poolPromise;
    const result = await pool.request().query(`
      SELECT b.id, b.title, b.isbn, b.publisher, b.year_published, b.description, 
             b.cover_front_url, b.cover_back_url, b.status, b.created_at, b.updated_at,
             ba.author_name
      FROM books b
      LEFT JOIN book_authors ba ON b.id = ba.book_id
      ORDER BY b.created_at DESC
    `);

    // Group books with their authors
    const booksMap = new Map();
    result.recordset.forEach((row) => {
      if (!booksMap.has(row.id)) {
        booksMap.set(row.id, {
          id: row.id,
          title: row.title,
          isbn: row.isbn,
          publisher: row.publisher,
          year_published: row.year_published,
          description: row.description,
          cover_front_url: row.cover_front_url,
          cover_back_url: row.cover_back_url,
          status: row.status,
          created_at: row.created_at,
          updated_at: row.updated_at,
          authors: [],
        });
      }
      if (row.author_name) {
        booksMap.get(row.id).authors.push(row.author_name);
      }
    });

    const books = Array.from(booksMap.values());
    console.log(
      "Books with images:",
      books.map((b) => ({
        id: b.id,
        title: b.title,
        cover_front_url: b.cover_front_url,
        cover_back_url: b.cover_back_url,
      }))
    );
    res.json(books);
  } catch (err) {
    res.status(500).send(err.message);
  }
});

// API lấy danh sách users
app.get("/users", async (req, res) => {
  try {
    const pool = await poolPromise;
    const result = await pool.request().query("SELECT * FROM users");
    res.json(result.recordset);
  } catch (err) {
    res.status(500).send(err.message);
  }
});

// API thêm sách (yêu cầu authentication)
app.post("/books", authenticateToken, async (req, res) => {
  const {
    title,
    author,
    isbn,
    publisher,
    year_published,
    description,
    status,
    cover_front_url,
    cover_back_url,
  } = req.body;

  try {
    const pool = await poolPromise;

    // Insert book
    const result = await pool
      .request()
      .input("title", sql.NVarChar, title)
      .input("isbn", sql.VarChar, isbn)
      .input("publisher", sql.NVarChar, publisher)
      .input("year_published", sql.Int, year_published)
      .input("description", sql.NVarChar, description)
      .input("cover_front_url", sql.NVarChar, cover_front_url)
      .input("cover_back_url", sql.NVarChar, cover_back_url)
      .input("created_by", sql.UniqueIdentifier, req.user.id)
      .input("status", sql.VarChar, status || "draft").query(`
        INSERT INTO books (id, title, isbn, publisher, year_published, description, cover_front_url, cover_back_url, created_by, status, created_at, updated_at)
        OUTPUT INSERTED.id
        VALUES (NEWID(), @title, @isbn, @publisher, @year_published, @description, @cover_front_url, @cover_back_url, @created_by, @status, SYSDATETIME(), SYSDATETIME())
      `);

    const bookId = result.recordset[0].id;

    // Insert author if provided
    if (author && author.trim()) {
      await pool
        .request()
        .input("book_id", sql.UniqueIdentifier, bookId)
        .input("author_name", sql.NVarChar, author.trim()).query(`
          INSERT INTO book_authors (book_id, author_name)
          VALUES (@book_id, @author_name)
        `);
    }

    res.json({
      message: "✅ Thêm sách thành công",
      bookId: bookId,
    });
  } catch (err) {
    console.error("Error adding book:", err);
    res.status(500).json({ message: "Lỗi khi thêm sách" });
  }
});

// API cập nhật sách (yêu cầu authentication)
app.put("/books/:id", authenticateToken, async (req, res) => {
  const bookId = req.params.id;
  const {
    title,
    author,
    isbn,
    publisher,
    year_published,
    description,
    status,
    cover_front_url,
    cover_back_url,
  } = req.body;

  try {
    const pool = await poolPromise;

    // Update book
    await pool
      .request()
      .input("id", sql.UniqueIdentifier, bookId)
      .input("title", sql.NVarChar, title)
      .input("isbn", sql.VarChar, isbn)
      .input("publisher", sql.NVarChar, publisher)
      .input("year_published", sql.Int, year_published)
      .input("description", sql.NVarChar, description)
      .input("cover_front_url", sql.NVarChar, cover_front_url)
      .input("cover_back_url", sql.NVarChar, cover_back_url)
      .input("status", sql.VarChar, status || "draft").query(`
        UPDATE books
        SET title = @title,
            isbn = @isbn,
            publisher = @publisher,
            year_published = @year_published,
            description = @description,
            cover_front_url = @cover_front_url,
            cover_back_url = @cover_back_url,
            status = @status,
            updated_at = SYSDATETIME()
        WHERE id = @id
      `);

    // Delete old authors and insert new one
    await pool
      .request()
      .input("book_id", sql.UniqueIdentifier, bookId)
      .query(`DELETE FROM book_authors WHERE book_id = @book_id`);

    if (author && author.trim()) {
      // Split by comma if multiple authors
      const authors = author
        .split(",")
        .map((a) => a.trim())
        .filter((a) => a);
      for (const authorName of authors) {
        await pool
          .request()
          .input("book_id", sql.UniqueIdentifier, bookId)
          .input("author_name", sql.NVarChar, authorName).query(`
            INSERT INTO book_authors (book_id, author_name)
            VALUES (@book_id, @author_name)
          `);
      }
    }

    res.json({
      message: "✅ Cập nhật sách thành công",
      bookId: bookId,
    });
  } catch (err) {
    console.error("Error updating book:", err);
    res.status(500).json({ message: "Lỗi khi cập nhật sách" });
  }
});

// API xóa sách (yêu cầu authentication)
app.delete("/books/:id", authenticateToken, async (req, res) => {
  const bookId = req.params.id;

  try {
    const pool = await poolPromise;

    // Xóa authors trước (vì có foreign key constraint)
    await pool
      .request()
      .input("book_id", sql.UniqueIdentifier, bookId)
      .query("DELETE FROM book_authors WHERE book_id = @book_id");

    // Xóa sách
    const result = await pool
      .request()
      .input("book_id", sql.UniqueIdentifier, bookId)
      .query("DELETE FROM books WHERE id = @book_id");

    if (result.rowsAffected[0] === 0) {
      return res.status(404).json({ message: "Không tìm thấy sách" });
    }

    res.json({ message: "✅ Xóa sách thành công" });
  } catch (err) {
    console.error("Error deleting book:", err);
    res.status(500).json({ message: "Lỗi khi xóa sách" });
  }
});

// ==================== OCR ROUTES ====================

// API kiểm tra trạng thái OCR engines
app.get("/ocr/status", authenticateToken, (req, res) => {
  ocrController.checkStatus(req, res);
});

// API OCR sử dụng EasyOCR
app.post("/ocr/easyocr", authenticateToken, (req, res) => {
  ocrController.processEasyOCR(req, res);
});

// API OCR từ file upload
app.post(
  "/ocr/upload",
  authenticateToken,
  upload.single("coverImage"),
  (req, res) => {
    ocrController.processUploadedFile(req, res);
  }
);

// ==================== PROFILE MANAGEMENT ROUTES ====================

// Get user profile stats
app.get("/api/profile/stats", authenticateToken, async (req, res) => {
  try {
    const pool = await poolPromise;
    
    // Count books by user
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
});

// Update user profile
app.put("/api/profile/update", authenticateToken, async (req, res) => {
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
});

// Change password
app.put("/api/profile/change-password", authenticateToken, async (req, res) => {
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
});

// ====================================================

app.listen(3000, () => console.log("🚀 Server running on port 3000"));
