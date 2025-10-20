const bookHelpers = require("../bookHelpers");

/**
 * Get all books
 * GET /api/books
 * User: chỉ thấy sách approved
 * Admin: thấy tất cả sách
 */
exports.getAllBooks = async (req, res) => {
  try {
    const books = await bookHelpers.getAllBooksWithAuthors(req.user.role);

    res.json({
      success: true,
      books: books,
      userRole: req.user.role,
    });
  } catch (err) {
    console.error("Get books error:", err);
    res.status(500).json({
      success: false,
      error: "Lỗi khi lấy danh sách sách",
    });
  }
};

/**
 * Get single book by ID
 * GET /api/books/:id
 */
exports.getBookById = async (req, res) => {
  const { id } = req.params;

  try {
    const book = await bookHelpers.getBookWithAuthors(id);

    if (!book) {
      return res.status(404).json({
        success: false,
        error: "Không tìm thấy sách",
      });
    }

    res.json({
      success: true,
      book: book,
    });
  } catch (err) {
    console.error("Get book error:", err);
    res.status(500).json({
      success: false,
      error: "Lỗi khi lấy thông tin sách",
    });
  }
};

/**
 * Create new book
 * POST /api/books
 * User: tạo sách với approval_status = pending
 * Admin: tạo sách với approval_status = approved
 */
exports.createBook = async (req, res) => {
  console.log("📚 CREATE BOOK - User:", req.user?.email, "| Role:", req.user?.role);
  console.log("📚 CREATE BOOK - Data:", req.body);
  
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

    const message =
      req.user.role === "admin"
        ? "Thêm sách thành công!"
        : "Sách đã được gửi và đang chờ Admin phê duyệt";

    res.json({
      success: true,
      message: message,
      bookId: bookId,
    });
  } catch (err) {
    console.error("Create book error:", err);
    res.status(500).json({
      success: false,
      error: "Lỗi khi thêm sách",
    });
  }
};

/**
 * Update book
 * PUT /api/books/:id
 * Admin only (via middleware)
 */
exports.updateBook = async (req, res) => {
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

  if (!title) {
    return res.status(400).json({
      success: false,
      error: "Tiêu đề là bắt buộc",
    });
  }

  try {
    const updated = await bookHelpers.updateBookWithAuthors(id, {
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

    if (updated) {
      res.json({
        success: true,
        message: "Cập nhật sách thành công",
      });
    } else {
      res.status(404).json({
        success: false,
        error: "Không tìm thấy sách",
      });
    }
  } catch (err) {
    console.error("Update book error:", err);
    res.status(500).json({
      success: false,
      error: "Lỗi khi cập nhật sách",
    });
  }
};

/**
 * Delete book
 * DELETE /api/books/:id
 * Admin only (via middleware)
 */
exports.deleteBook = async (req, res) => {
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
};

/**
 * Approve book
 * PUT /api/books/:id/approve
 * Admin only
 */
exports.approveBook = async (req, res) => {
  const { id } = req.params;
  const { poolPromise, sql } = require("../db");

  try {
    const pool = await poolPromise;

    await pool
      .request()
      .input("bookId", sql.UniqueIdentifier, id)
      .input("adminId", sql.UniqueIdentifier, req.user.id)
      .query(`
        UPDATE books 
        SET approval_status = 'approved',
            approved_by = @adminId,
            approved_at = GETDATE()
        WHERE id = @bookId
      `);

    res.json({
      success: true,
      message: "Phê duyệt sách thành công",
    });
  } catch (err) {
    console.error("Approve book error:", err);
    res.status(500).json({
      success: false,
      error: "Lỗi khi phê duyệt sách",
    });
  }
};

/**
 * Reject book
 * PUT /api/books/:id/reject
 * Admin only
 */
exports.rejectBook = async (req, res) => {
  const { id } = req.params;
  const { reason } = req.body;
  const { poolPromise, sql } = require("../db");

  try {
    const pool = await poolPromise;

    await pool
      .request()
      .input("bookId", sql.UniqueIdentifier, id)
      .input("reason", sql.NVarChar, reason || "Không đạt yêu cầu")
      .query(`
        UPDATE books 
        SET approval_status = 'rejected',
            rejected_reason = @reason,
            approved_at = GETDATE()
        WHERE id = @bookId
      `);

    res.json({
      success: true,
      message: "Từ chối sách thành công",
    });
  } catch (err) {
    console.error("Reject book error:", err);
    res.status(500).json({
      success: false,
      error: "Lỗi khi từ chối sách",
    });
  }
};
