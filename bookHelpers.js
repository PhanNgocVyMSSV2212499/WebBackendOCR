// =============================================
// Book Helper Functions
// Purpose: Functions to handle books with authors relationship
// =============================================

const { sql, poolPromise } = require("./db");

/**
 * Get all books with their authors
 */
async function getAllBooksWithAuthors(userRole = "user") {
  const pool = await poolPromise;

  // Admin thấy tất cả sách, User chỉ thấy sách đã approved
  const approvalFilter =
    userRole === "admin" ? "" : "WHERE b.approval_status = 'approved'";

  // Get all books với UTF-8 encoding
  const booksResult = await pool.request().query(`
    SELECT 
      b.id,
      CAST(b.title AS NVARCHAR(MAX)) as title,
      b.isbn,
      CAST(b.publisher AS NVARCHAR(MAX)) as publisher,
      b.year_published,
      CAST(b.description AS NVARCHAR(MAX)) as description,
      b.cover_front_url,
      b.cover_inner_url,
      b.cover_back_url,
      b.created_by,
      b.status,
      b.approval_status,
      b.approved_by,
      b.approved_at,
      b.rejected_reason,
      b.created_at,
      b.updated_at,
      CAST(u.name AS NVARCHAR(MAX)) as creator_name,
      CAST(approver.name AS NVARCHAR(MAX)) as approver_name
    FROM books b
    LEFT JOIN users u ON b.created_by = u.id
    LEFT JOIN users approver ON b.approved_by = approver.id
    ${approvalFilter}
    ORDER BY b.created_at DESC
  `);

  // Get all authors
  const authorsResult = await pool.request().query(`
    SELECT 
      book_id, 
      CAST(author_name AS NVARCHAR(MAX)) as author_name
    FROM book_authors
  `);

  // Combine books with their authors
  const books = booksResult.recordset.map((book) => {
    const authors = authorsResult.recordset
      .filter((a) => a.book_id === book.id)
      .map((a) => a.author_name);

    return {
      ...book,
      authors: authors.length > 0 ? authors : [],
    };
  });

  return books;
}

/**
 * Get single book with authors
 */
async function getBookWithAuthors(bookId) {
  const pool = await poolPromise;

  const bookResult = await pool
    .request()
    .input("bookId", sql.UniqueIdentifier, bookId).query(`
      SELECT b.*, u.name as creator_name
      FROM books b
      LEFT JOIN users u ON b.created_by = u.id
      WHERE b.id = @bookId
    `);

  if (bookResult.recordset.length === 0) {
    return null;
  }

  const book = bookResult.recordset[0];

  const authorsResult = await pool
    .request()
    .input("bookId", sql.UniqueIdentifier, bookId)
    .query("SELECT author_name FROM book_authors WHERE book_id = @bookId");

  book.authors = authorsResult.recordset.map((a) => a.author_name);

  return book;
}

/**
 * Create book with authors
 */
async function createBookWithAuthors(bookData, userId, userRole = "user") {
  const pool = await poolPromise;
  const transaction = pool.transaction();

  try {
    await transaction.begin();

    // Admin tạo sách tự động approved, User tạo sách phải chờ duyệt
    const approvalStatus = userRole === "admin" ? "approved" : "pending";
    const approvedBy = userRole === "admin" ? userId : null;
    const approvedAt = userRole === "admin" ? new Date() : null;

    // Insert book
    const bookResult = await transaction
      .request()
      .input("title", sql.NVarChar, bookData.title)
      .input("isbn", sql.VarChar, bookData.isbn || null)
      .input("publisher", sql.NVarChar, bookData.publisher || null)
      .input("year_published", sql.Int, bookData.year_published || null)
      .input("description", sql.NVarChar, bookData.description || null)
      .input("cover_front_url", sql.NVarChar, bookData.cover_front_url || null)
      .input("cover_inner_url", sql.NVarChar, bookData.cover_inner_url || null)
      .input("cover_back_url", sql.NVarChar, bookData.cover_back_url || null)
      .input("created_by", sql.UniqueIdentifier, userId)
      .input("status", sql.VarChar, bookData.status || "draft")
      .input("approval_status", sql.NVarChar, approvalStatus)
      .input("approved_by", sql.UniqueIdentifier, approvedBy)
      .input("approved_at", sql.DateTime, approvedAt).query(`
        INSERT INTO books (title, isbn, publisher, year_published, description, 
                          cover_front_url, cover_inner_url, cover_back_url, 
                          created_by, status, approval_status, approved_by, approved_at)
        OUTPUT INSERTED.id
        VALUES (@title, @isbn, @publisher, @year_published, @description,
                @cover_front_url, @cover_inner_url, @cover_back_url,
                @created_by, @status, @approval_status, @approved_by, @approved_at)
      `);

    const bookId = bookResult.recordset[0].id;

    // Insert authors if provided
    if (
      bookData.authors &&
      Array.isArray(bookData.authors) &&
      bookData.authors.length > 0
    ) {
      for (const authorName of bookData.authors) {
        if (authorName && authorName.trim()) {
          await transaction
            .request()
            .input("bookId", sql.UniqueIdentifier, bookId)
            .input("authorName", sql.NVarChar, authorName.trim())
            .query(
              "INSERT INTO book_authors (book_id, author_name) VALUES (@bookId, @authorName)"
            );
        }
      }
    }

    await transaction.commit();
    return bookId;
  } catch (error) {
    await transaction.rollback();
    throw error;
  }
}

/**
 * Update book with authors
 */
async function updateBookWithAuthors(bookId, bookData) {
  const pool = await poolPromise;
  const transaction = pool.transaction();

  try {
    await transaction.begin();

    // Update book
    await transaction
      .request()
      .input("bookId", sql.UniqueIdentifier, bookId)
      .input("title", sql.NVarChar, bookData.title)
      .input("isbn", sql.VarChar, bookData.isbn || null)
      .input("publisher", sql.NVarChar, bookData.publisher || null)
      .input("year_published", sql.Int, bookData.year_published || null)
      .input("description", sql.NVarChar, bookData.description || null)
      .input("cover_front_url", sql.NVarChar, bookData.cover_front_url || null)
      .input("cover_inner_url", sql.NVarChar, bookData.cover_inner_url || null)
      .input("cover_back_url", sql.NVarChar, bookData.cover_back_url || null)
      .input("status", sql.VarChar, bookData.status || "draft").query(`
        UPDATE books 
        SET title = @title,
            isbn = @isbn,
            publisher = @publisher,
            year_published = @year_published,
            description = @description,
            cover_front_url = @cover_front_url,
            cover_inner_url = @cover_inner_url,
            cover_back_url = @cover_back_url,
            status = @status,
            updated_at = SYSUTCDATETIME()
        WHERE id = @bookId
      `);

    // Delete existing authors
    await transaction
      .request()
      .input("bookId", sql.UniqueIdentifier, bookId)
      .query("DELETE FROM book_authors WHERE book_id = @bookId");

    // Insert new authors
    if (
      bookData.authors &&
      Array.isArray(bookData.authors) &&
      bookData.authors.length > 0
    ) {
      for (const authorName of bookData.authors) {
        if (authorName && authorName.trim()) {
          await transaction
            .request()
            .input("bookId", sql.UniqueIdentifier, bookId)
            .input("authorName", sql.NVarChar, authorName.trim())
            .query(
              "INSERT INTO book_authors (book_id, author_name) VALUES (@bookId, @authorName)"
            );
        }
      }
    }

    await transaction.commit();
    return true;
  } catch (error) {
    await transaction.rollback();
    throw error;
  }
}

/**
 * Delete book (cascade will delete authors)
 */
async function deleteBook(bookId) {
  const pool = await poolPromise;

  try {
    // Xóa authors trước (vì có foreign key constraint)
    await pool
      .request()
      .input("bookId", sql.UniqueIdentifier, bookId)
      .query("DELETE FROM book_authors WHERE book_id = @bookId");

    // Xóa sách
    const result = await pool
      .request()
      .input("bookId", sql.UniqueIdentifier, bookId)
      .query("DELETE FROM books WHERE id = @bookId");

    return result.rowsAffected[0] > 0;
  } catch (err) {
    console.error("Error in deleteBook:", err);
    throw err;
  }
}

module.exports = {
  getAllBooksWithAuthors,
  getBookWithAuthors,
  createBookWithAuthors,
  updateBookWithAuthors,
  deleteBook,
};
