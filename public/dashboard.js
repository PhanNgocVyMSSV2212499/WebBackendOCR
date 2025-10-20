// Kiểm tra authentication khi load trang
document.addEventListener("DOMContentLoaded", async () => {
  const token = localStorage.getItem("token");
  if (!token) {
    window.location.href = "/login.html";
    return;
  }

  // Xác thực token với server
  try {
    const response = await fetch("/api/auth/me", {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    if (!response.ok) {
      throw new Error("Invalid token");
    }

    const data = await response.json();
    if (!data.success) {
      throw new Error("Authentication failed");
    }

    // Hiển thị thông tin user
    document.getElementById("userName").textContent =
      data.user.name || data.user.email;
    
    // Debug: Hiển thị role
    console.log("🔐 User authenticated:", data.user.name, "| Role:", data.user.role);
  } catch (err) {
    console.error("Authentication error:", err);
    localStorage.clear();
    window.location.href = "/login.html";
    return;
  }

  // Load danh sách sách
  await loadBooks();
});

// Biến global
let currentBooks = [];
let editingBookId = null;
let currentAuthors = []; // Danh sách tác giả hiện tại
let userRole = null; // Lưu role của user hiện tại

// Hàm loại bỏ dấu tiếng Việt
function removeVietnameseTones(str) {
  if (!str) return "";

  // Chuyển về lowercase trước
  str = str.toLowerCase();

  // Loại bỏ dấu
  str = str.replace(/à|á|ạ|ả|ã|â|ầ|ấ|ậ|ẩ|ẫ|ă|ằ|ắ|ặ|ẳ|ẵ/g, "a");
  str = str.replace(/è|é|ẹ|ẻ|ẽ|ê|ề|ế|ệ|ể|ễ/g, "e");
  str = str.replace(/ì|í|ị|ỉ|ĩ/g, "i");
  str = str.replace(/ò|ó|ọ|ỏ|õ|ô|ồ|ố|ộ|ổ|ỗ|ơ|ờ|ớ|ợ|ở|ỡ/g, "o");
  str = str.replace(/ù|ú|ụ|ủ|ũ|ư|ừ|ứ|ự|ử|ữ/g, "u");
  str = str.replace(/ỳ|ý|ỵ|ỷ|ỹ/g, "y");
  str = str.replace(/đ/g, "d");

  // Loại bỏ ký tự đặc biệt
  str = str.replace(/[^a-z0-9\s]/g, "");

  return str;
}

// Layout selection
let selectedLayoutType = "standard";

// Hàm thêm tác giả
function addAuthor() {
  const authorInput = document.getElementById("bookAuthor");
  const authorName = authorInput.value.trim();

  if (!authorName) {
    showMessage("⚠️ Vui lòng nhập tên tác giả", "error");
    return;
  }

  // Kiểm tra trùng lặp
  if (currentAuthors.includes(authorName)) {
    showMessage("⚠️ Tác giả này đã được thêm", "error");
    return;
  }

  // Thêm vào danh sách
  currentAuthors.push(authorName);

  // Clear input
  authorInput.value = "";

  // Hiển thị danh sách
  renderAuthorsList();

  console.log("[Authors] Danh sách tác giả:", currentAuthors);
}

// Hàm xóa tác giả
function removeAuthor(authorName) {
  currentAuthors = currentAuthors.filter((name) => name !== authorName);
  renderAuthorsList();
  console.log("[Authors] Đã xóa tác giả:", authorName);
}

// Hàm hiển thị danh sách tác giả
function renderAuthorsList() {
  const authorsList = document.getElementById("authorsList");

  if (currentAuthors.length === 0) {
    authorsList.innerHTML =
      '<span style="color: #999; font-style: italic;">Chưa có tác giả nào</span>';
    return;
  }

  authorsList.innerHTML = currentAuthors
    .map(
      (author) => `
    <span style="
      display: inline-flex;
      align-items: center;
      gap: 8px;
      background: #e3f2fd;
      color: #1976d2;
      padding: 6px 12px;
      border-radius: 20px;
      font-size: 14px;
    ">
      👤 ${author}
      <button 
        type="button"
        onclick="removeAuthor('${author.replace(/'/g, "\\'")}')"
        style="
          background: transparent;
          border: none;
          color: #d32f2f;
          cursor: pointer;
          font-size: 16px;
          padding: 0;
          margin-left: 4px;
        "
        title="Xóa tác giả"
      >×</button>
    </span>
  `
    )
    .join("");
}

// Cho phép nhấn Enter để thêm tác giả
document.addEventListener("DOMContentLoaded", () => {
  const authorInput = document.getElementById("bookAuthor");
  if (authorInput) {
    authorInput.addEventListener("keypress", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        addAuthor();
      }
    });
  }
});

function selectLayout(layoutType) {
  selectedLayoutType = layoutType;

  // Remove selected class from all cards
  document.querySelectorAll(".layout-card").forEach((card) => {
    card.classList.remove("selected");
  });

  // Add selected class to chosen card
  const selectedCard = document.getElementById(`layout-${layoutType}`);
  if (selectedCard) {
    selectedCard.classList.add("selected");
  }

  // Update hidden input
  document.getElementById("selectedLayout").value = layoutType;

  console.log(`[Layout] Đã chọn layout: ${layoutType}`);
}

// Hàm preview nhiều ảnh
function previewMultipleImages(input) {
  const previewDiv = document.getElementById("imagesPreview");
  previewDiv.innerHTML = ""; // Clear previous previews

  if (input.files && input.files.length > 0) {
    // Hiển thị layout selector khi có ảnh
    document.getElementById("layoutSelector").style.display = "block";

    // Select default layout
    selectLayout("standard");

    Array.from(input.files).forEach((file, index) => {
      const reader = new FileReader();
      reader.onload = function (e) {
        const imageCard = document.createElement("div");
        imageCard.style.cssText =
          "position: relative; border: 2px solid #ddd; border-radius: 8px; overflow: hidden; background: #f8f9fa;";
        imageCard.innerHTML = `
          <img src="${
            e.target.result
          }" style="width: 100%; height: 150px; object-fit: cover;">
          <div style="padding: 5px; font-size: 11px; text-align: center; background: #fff;">
            Ảnh ${index + 1}
          </div>
        `;
        previewDiv.appendChild(imageCard);
      };
      reader.readAsDataURL(file);
    });
  } else {
    // Ẩn layout selector khi không có ảnh
    document.getElementById("layoutSelector").style.display = "none";
  }
}

// Hàm preview ảnh khi người dùng chọn file (giữ lại cho compatibility)
function previewImage(input, previewId) {
  const preview = document.getElementById(previewId);
  preview.innerHTML = "";

  if (input.files && input.files[0]) {
    const reader = new FileReader();
    reader.onload = function (e) {
      const img = document.createElement("img");
      img.src = e.target.result;
      img.className = "image-preview";
      img.style.maxWidth = "200px";
      img.style.maxHeight = "200px";
      img.style.border = "1px solid #ddd";
      img.style.borderRadius = "5px";
      preview.appendChild(img);
    };
    reader.readAsDataURL(input.files[0]);
  }
}

// Hàm upload ảnh
async function uploadImage(file) {
  if (!file) return null;

  const formData = new FormData();
  formData.append("coverImage", file);

  try {
    const token = localStorage.getItem("token");
    const response = await fetch("/upload", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: formData,
    });

    if (!response.ok) {
      throw new Error("Upload failed");
    }

    const result = await response.json();
    return result.fileUrl;
  } catch (error) {
    console.error("Error uploading image:", error);
    throw error;
  }
}

// Hàm load danh sách sách
async function loadBooks() {
  try {
    const token = localStorage.getItem("token");
    const response = await fetch("/api/books", {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    if (!response.ok) {
      throw new Error("Failed to load books");
    }

    const data = await response.json();
    const books = data.books || [];
    userRole = data.userRole || "user"; // Lưu role từ API

    console.log("Loaded books:", books);
    console.log("User role:", userRole); // Debug
    console.log(
      "First book images:",
      books[0]
        ? {
            cover_front_url: books[0].cover_front_url,
            cover_back_url: books[0].cover_back_url,
          }
        : "No books"
    );
    currentBooks = books;

    // Hiển thị role badge
    updateRoleBadge();

    // Populate filter dropdowns
    populateFilters(books);

    // Update results count
    updateResultsCount(books.length, books.length);

    displayBooks(books);
  } catch (error) {
    console.error("Error loading books:", error);
    showMessage("❌ Không thể tải danh sách sách", "error");
  } finally {
    document.getElementById("loading").style.display = "none";
    document.getElementById("booksGrid").style.display = "grid";
  }
}

// Hiển thị role badge
function updateRoleBadge() {
  const badge = document.getElementById("userRoleBadge");
  if (badge && userRole) {
    badge.className = userRole;
    badge.textContent = userRole === "admin" ? "👑 Admin" : "👤 User";
  }

  // Hiện nút quản lý user cho admin
  const userManagementBtn = document.getElementById("userManagementBtn");
  if (userManagementBtn && userRole === "admin") {
    userManagementBtn.style.display = "inline-block";
  }
}

// Populate filter dropdowns
function populateFilters(books) {
  // Get unique years
  const years = [
    ...new Set(books.map((b) => b.year_published).filter((y) => y)),
  ].sort((a, b) => b - a);
  const yearSelect = document.getElementById("filterYear");
  if (yearSelect) {
    yearSelect.innerHTML = '<option value="">Tất cả năm</option>';
    years.forEach((year) => {
      yearSelect.innerHTML += `<option value="${year}">${year}</option>`;
    });
  }

  // Get unique publishers
  const publishers = [
    ...new Set(books.map((b) => b.publisher).filter((p) => p)),
  ].sort();
  const publisherSelect = document.getElementById("filterPublisher");
  if (publisherSelect) {
    publisherSelect.innerHTML = '<option value="">Tất cả nhà xuất bản</option>';
    publishers.forEach((publisher) => {
      publisherSelect.innerHTML += `<option value="${publisher}">${publisher}</option>`;
    });
  }
}

// Apply filters
function applyFilters() {
  const searchBox = document.getElementById("searchBox");
  const searchTerm = searchBox ? searchBox.value.toLowerCase().trim() : "";

  const yearSelect = document.getElementById("filterYear");
  const selectedYear = yearSelect ? yearSelect.value : "";

  const publisherSelect = document.getElementById("filterPublisher");
  const selectedPublisher = publisherSelect ? publisherSelect.value : "";

  const statusSelect = document.getElementById("filterStatus");
  const selectedStatus = statusSelect ? statusSelect.value : "";

  let filteredBooks = currentBooks;

  // Apply search term filter (with Vietnamese tone removal)
  if (searchTerm) {
    // Loại bỏ dấu của từ khóa tìm kiếm
    const searchTermNoTone = removeVietnameseTones(searchTerm);

    filteredBooks = filteredBooks.filter((book) => {
      // Tìm kiếm thông thường (có dấu)
      const normalMatch =
        (book.title && book.title.toLowerCase().includes(searchTerm)) ||
        (book.authors &&
          book.authors.some((author) =>
            author.toLowerCase().includes(searchTerm)
          )) ||
        (book.isbn && book.isbn.toLowerCase().includes(searchTerm)) ||
        (book.publisher && book.publisher.toLowerCase().includes(searchTerm)) ||
        (book.year_published &&
          book.year_published.toString().includes(searchTerm)) ||
        (book.description &&
          book.description.toLowerCase().includes(searchTerm));

      // Nếu đã tìm thấy với tìm kiếm thông thường, return true
      if (normalMatch) return true;

      // Nếu không, thử tìm kiếm không dấu
      const titleNoTone = removeVietnameseTones(book.title || "");
      const authorsNoTone = book.authors
        ? book.authors.map((a) => removeVietnameseTones(a))
        : [];
      const publisherNoTone = removeVietnameseTones(book.publisher || "");
      const descriptionNoTone = removeVietnameseTones(book.description || "");

      return (
        titleNoTone.includes(searchTermNoTone) ||
        authorsNoTone.some((author) => author.includes(searchTermNoTone)) ||
        publisherNoTone.includes(searchTermNoTone) ||
        descriptionNoTone.includes(searchTermNoTone)
      );
    });
  }

  // Apply year filter
  if (selectedYear) {
    filteredBooks = filteredBooks.filter(
      (book) => book.year_published == selectedYear
    );
  }

  // Apply publisher filter
  if (selectedPublisher) {
    filteredBooks = filteredBooks.filter(
      (book) => book.publisher === selectedPublisher
    );
  }

  // Apply status filter
  if (selectedStatus) {
    filteredBooks = filteredBooks.filter(
      (book) => book.status === selectedStatus
    );
  }

  displayBooks(filteredBooks);
  updateResultsCount(filteredBooks.length, currentBooks.length);
}

// Reset filters
function resetFilters() {
  const searchBox = document.getElementById("searchBox");
  if (searchBox) searchBox.value = "";

  const yearSelect = document.getElementById("filterYear");
  if (yearSelect) yearSelect.value = "";

  const publisherSelect = document.getElementById("filterPublisher");
  if (publisherSelect) publisherSelect.value = "";

  const statusSelect = document.getElementById("filterStatus");
  if (statusSelect) statusSelect.value = "";

  toggleClearButton();
  displayBooks(currentBooks);
  updateResultsCount(currentBooks.length, currentBooks.length);
  showMessage("✅ Đã xóa tất cả bộ lọc", "success");
}

// Update results count
function updateResultsCount(filtered, total) {
  const countEl = document.getElementById("resultsCount");
  if (countEl) {
    if (filtered === total) {
      countEl.textContent = `📚 ${total} sách`;
    } else {
      countEl.textContent = `📚 ${filtered}/${total} sách`;
    }
  }
}

// Hiển thị danh sách sách
function displayBooks(books) {
  console.log("📋 displayBooks called - userRole:", userRole, "| books count:", books.length);
  
  const booksGrid = document.getElementById("booksGrid");

  if (books.length === 0) {
    booksGrid.innerHTML = `
      <div style="grid-column: 1/-1; text-align: center; padding: 3rem; color: #666;">
        <h3>📚 Chưa có sách nào</h3>
        <p>Hãy thêm sách đầu tiên của bạn!</p>
      </div>
    `;
    return;
  }

  booksGrid.innerHTML = books
    .map((book) => {
      // Xác định badge approval status
      let approvalBadge = "";
      if (userRole === "admin" && book.approval_status) {
        const badges = {
          pending:
            '<span style="background: #ff9800; color: white; padding: 4px 8px; border-radius: 4px; font-size: 12px; font-weight: bold;">⏳ Chờ duyệt</span>',
          approved:
            '<span style="background: #4caf50; color: white; padding: 4px 8px; border-radius: 4px; font-size: 12px; font-weight: bold;">✅ Đã duyệt</span>',
          rejected:
            '<span style="background: #f44336; color: white; padding: 4px 8px; border-radius: 4px; font-size: 12px; font-weight: bold;">❌ Từ chối</span>',
        };
        approvalBadge = badges[book.approval_status] || "";
      }

      // Nút phê duyệt cho Admin (chỉ hiện với sách pending)
      let approvalButtons = "";
      if (userRole === "admin" && book.approval_status === "pending") {
        approvalButtons = `
            <button class="btn" style="background: #4caf50; color: white;" onclick="approveBook('${book.id}')">✓ Duyệt</button>
            <button class="btn" style="background: #f44336; color: white;" onclick="rejectBook('${book.id}')">✗ Từ chối</button>
          `;
      }

      return `
    <div class="book-card">
      ${
        approvalBadge
          ? `<div style="position: absolute; top: 10px; right: 10px; z-index: 10;">${approvalBadge}</div>`
          : ""
      }
      ${
        book.cover_front_url
          ? `<img src="${escapeHtml(
              book.cover_front_url
            )}" class="book-cover" alt="Bìa sách">`
          : ""
      }
      <div class="book-card-content">
        <div class="book-title">${escapeHtml(book.title)}</div>
        <div class="book-author">
          ${
            book.authors && book.authors.length > 0
              ? book.authors.map((a) => escapeHtml(a)).join(", ")
              : "Chưa có tác giả"
          }
        </div>
        <div class="book-info">
          ${book.isbn ? `ISBN: ${escapeHtml(book.isbn)}` : ""}<br>
          ${book.publisher ? `NXB: ${escapeHtml(book.publisher)}` : ""}<br>
          ${book.year_published ? `Năm: ${book.year_published}` : ""}
        </div>
        <div class="book-actions">
          <button class="btn btn-view" onclick="viewBook('${
            book.id
          }')">Xem</button>
          ${approvalButtons}
          ${
            userRole === "admin"
              ? `
          <button class="btn btn-edit" onclick="editBook('${book.id}')">Sửa</button>
          <button class="btn btn-delete" onclick="deleteBook('${book.id}')">Xóa</button>
          `
              : `<!-- No delete button: userRole="${userRole}" -->`
          }
        </div>
      </div>
    </div>
  `;
    })
    .join("");
}

// Tìm kiếm sách
function searchBooks() {
  // Use applyFilters instead to combine search with other filters
  applyFilters();
}

// Toggle nút xóa tìm kiếm
function toggleClearButton() {
  const searchBox = document.getElementById("searchBox");
  const clearBtn = document.getElementById("clearSearchBtn");

  if (searchBox.value.trim().length > 0) {
    clearBtn.classList.add("visible");
  } else {
    clearBtn.classList.remove("visible");
  }
}

// Xóa tìm kiếm
function clearSearch() {
  const searchBox = document.getElementById("searchBox");
  searchBox.value = "";
  toggleClearButton();
  resetFilters(); // Also reset all filters
}

// Mở modal thêm sách
function openAddBookModal() {
  editingBookId = null;
  document.getElementById("modalTitle").textContent = "Thêm sách mới";
  document.getElementById("submitBtnText").textContent = "Thêm sách";
  document.getElementById("bookForm").reset();

  // Clear image previews
  document.getElementById("imagesPreview").innerHTML = "";

  // Clear file input
  document.getElementById("coverImagesFile").value = "";

  // Reset authors list
  currentAuthors = [];
  renderAuthorsList();

  document.getElementById("bookModal").style.display = "block";
}

// Đóng modal
function closeBookModal() {
  document.getElementById("bookModal").style.display = "none";
  editingBookId = null;

  // Clear image previews
  document.getElementById("imagesPreview").innerHTML = "";

  // Clear authors list
  currentAuthors = [];
  renderAuthorsList();

  // Reset form
  document.getElementById("bookForm").reset();
}

// Xử lý form thêm/sửa sách
document.getElementById("bookForm").addEventListener("submit", async (e) => {
  e.preventDefault();

  // Kiểm tra danh sách tác giả
  if (currentAuthors.length === 0) {
    showMessage("⚠️ Vui lòng thêm ít nhất một tác giả", "error");
    return;
  }

  const bookData = {
    title: document.getElementById("bookTitle").value,
    authors: currentAuthors, // Gửi mảng authors thay vì author
    isbn: document.getElementById("bookISBN").value,
    publisher: document.getElementById("bookPublisher").value,
    year_published: parseInt(document.getElementById("bookYear").value) || null,
    description: document.getElementById("bookDescription").value,
    status: "draft",
  };

  try {
    // Upload tất cả ảnh đã chọn
    const coverFiles = document.getElementById("coverImagesFile").files;

    if (coverFiles && coverFiles.length > 0) {
      showMessage(`📤 Đang upload ${coverFiles.length} ảnh...`, "info");

      // Upload ảnh đầu tiên làm bìa trước
      if (coverFiles[0]) {
        bookData.cover_front_url = await uploadImage(coverFiles[0]);
      }

      // Upload ảnh thứ 2 làm bìa sau (nếu có)
      if (coverFiles[1]) {
        bookData.cover_back_url = await uploadImage(coverFiles[1]);
      }

      // Có thể mở rộng sau để lưu thêm ảnh khác (bìa trong, etc.)
    } else if (editingBookId && window.editingBookData) {
      // Keep old images if not uploading new ones
      bookData.cover_front_url = window.editingBookData.cover_front_url;
      bookData.cover_back_url = window.editingBookData.cover_back_url;
    }

    const token = localStorage.getItem("token");
    const payload = JSON.parse(atob(token.split(".")[1]));

    showMessage("💾 Đang lưu thông tin sách...", "info");

    let response;
    if (editingBookId) {
      // Update existing book
      response = await fetch(`/api/books/${editingBookId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(bookData),
      });
    } else {
      // Create new book
      bookData.created_by = payload.id;
      response = await fetch("/api/books", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(bookData),
      });
    }

    if (!response.ok) {
      const errorData = await response.json();
      console.error("Create book error:", errorData);
      throw new Error(errorData.error || "Failed to save book");
    }

    const result = await response.json();
    console.log("✅ Book created/updated successfully:", result);

    showMessage(
      editingBookId
        ? "✅ Cập nhật sách thành công!"
        : "✅ Thêm sách thành công!",
      "success"
    );
    closeBookModal();
    
    console.log("🔄 Reloading books...");
    await loadBooks();
    console.log("✅ Books reloaded, count:", currentBooks.length);
  } catch (error) {
    console.error("Error saving book:", error);
    showMessage("❌ Không thể lưu sách: " + error.message, "error");
  }
});

// Xem chi tiết sách
function viewBook(bookId) {
  const book = currentBooks.find((b) => b.id === bookId);
  if (!book) return;

  console.log("Viewing book:", book); // Debug log
  console.log("Image URLs:", {
    front: book.cover_front_url,
    back: book.cover_back_url,
  });

  // Điền thông tin vào modal
  document.getElementById("detailTitle").textContent = book.title;
  document.getElementById("detailAuthors").textContent =
    book.authors && book.authors.length > 0
      ? book.authors.join(", ")
      : "Chưa có tác giả";
  document.getElementById("detailISBN").textContent = book.isbn || "Chưa có";
  document.getElementById("detailPublisher").textContent =
    book.publisher || "Chưa có";
  document.getElementById("detailYear").textContent =
    book.year_published || "Chưa có";
  document.getElementById("detailStatus").textContent = getStatusText(
    book.status
  );
  document.getElementById("detailDescription").textContent =
    book.description || "Chưa có mô tả";

  // Format ngày tháng
  document.getElementById("detailCreatedAt").textContent = book.created_at
    ? new Date(book.created_at).toLocaleString("vi-VN")
    : "Chưa có";
  document.getElementById("detailUpdatedAt").textContent = book.updated_at
    ? new Date(book.updated_at).toLocaleString("vi-VN")
    : "Chưa có";

  // Hiển thị ảnh bìa trước
  const frontImg = document.getElementById("frontCoverImg");
  const noFrontCover = document.getElementById("noFrontCover");
  if (book.cover_front_url) {
    frontImg.src = book.cover_front_url;
    frontImg.style.display = "block";
    noFrontCover.style.display = "none";
  } else {
    frontImg.style.display = "none";
    noFrontCover.style.display = "block";
  }

  // Hiển thị ảnh bìa sau
  const backImg = document.getElementById("backCoverImg");
  const noBackCover = document.getElementById("noBackCover");
  if (book.cover_back_url) {
    backImg.src = book.cover_back_url;
    backImg.style.display = "block";
    noBackCover.style.display = "none";
  } else {
    backImg.style.display = "none";
    noBackCover.style.display = "block";
  }

  // Hiển thị modal
  document.getElementById("viewBookModal").style.display = "block";
}

// Đóng modal xem chi tiết
function closeViewBookModal() {
  document.getElementById("viewBookModal").style.display = "none";
}

// Hàm chuyển đổi status thành text dễ đọc
function getStatusText(status) {
  const statusMap = {
    draft: "📝 Bản nháp",
    published: "✅ Đã xuất bản",
    archived: "📦 Đã lưu trữ",
  };
  return statusMap[status] || status;
}

// Sửa sách
function editBook(bookId) {
  // Kiểm tra quyền
  if (userRole !== "admin") {
    showMessage("⛔ Chỉ Admin mới có quyền sửa sách", "error");
    return;
  }

  const book = currentBooks.find((b) => b.id === bookId);
  if (!book) return;

  editingBookId = bookId;

  // Store old image URLs for update
  window.editingBookData = {
    cover_front_url: book.cover_front_url,
    cover_back_url: book.cover_back_url,
  };

  document.getElementById("modalTitle").textContent = "Sửa thông tin sách";
  document.getElementById("submitBtnText").textContent = "Cập nhật sách";

  document.getElementById("bookTitle").value = book.title;

  // Load authors into currentAuthors array
  currentAuthors =
    book.authors && book.authors.length > 0 ? [...book.authors] : [];
  renderAuthorsList();

  document.getElementById("bookISBN").value = book.isbn || "";
  document.getElementById("bookPublisher").value = book.publisher || "";
  document.getElementById("bookYear").value = book.year_published || "";
  document.getElementById("bookDescription").value = book.description || "";

  document.getElementById("bookModal").style.display = "block";
}

// Xóa sách
async function deleteBook(bookId) {
  console.log("🗑️ deleteBook called - bookId:", bookId, "| userRole:", userRole);
  
  // Kiểm tra quyền
  if (userRole !== "admin") {
    console.error("❌ DELETE BLOCKED: userRole =", userRole, "(expected: admin)");
    showMessage("⛔ Chỉ Admin mới có quyền xóa sách", "error");
    return;
  }
  
  console.log("✅ Role check passed, showing confirm dialog...");

  if (!confirm("Bạn có chắc chắn muốn xóa sách này?")) {
    return;
  }

  try {
    const token = localStorage.getItem("token");
    const response = await fetch(`/api/books/${bookId}`, {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    if (!response.ok) {
      const data = await response.json();
      throw new Error(data.message || "Failed to delete book");
    }

    showMessage("✅ Xóa sách thành công!", "success");
    await loadBooks();
  } catch (error) {
    console.error("Error deleting book:", error);
    showMessage(`❌ ${error.message}`, "error");
  }
}

// Phê duyệt sách (Admin only)
async function approveBook(bookId) {
  if (userRole !== "admin") {
    showMessage("⛔ Chỉ Admin mới có quyền phê duyệt sách", "error");
    return;
  }

  if (!confirm("Bạn có chắc chắn muốn phê duyệt sách này?")) {
    return;
  }

  try {
    const token = localStorage.getItem("token");
    const response = await fetch(`/api/books/${bookId}/approve`, {
      method: "PUT",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
    });

    if (!response.ok) {
      const data = await response.json();
      throw new Error(data.error || "Failed to approve book");
    }

    showMessage("✅ Đã phê duyệt sách thành công!", "success");
    await loadBooks();
  } catch (error) {
    console.error("Error approving book:", error);
    showMessage(`❌ ${error.message}`, "error");
  }
}

// Từ chối sách (Admin only)
async function rejectBook(bookId) {
  if (userRole !== "admin") {
    showMessage("⛔ Chỉ Admin mới có quyền từ chối sách", "error");
    return;
  }

  const reason = prompt("Lý do từ chối (không bắt buộc):");

  if (reason === null) {
    // User cancelled
    return;
  }

  try {
    const token = localStorage.getItem("token");
    const response = await fetch(`/api/books/${bookId}/reject`, {
      method: "PUT",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ reason: reason || "Không có lý do" }),
    });

    if (!response.ok) {
      const data = await response.json();
      throw new Error(data.error || "Failed to reject book");
    }

    showMessage("✅ Đã từ chối sách", "success");
    await loadBooks();
  } catch (error) {
    console.error("Error rejecting book:", error);
    showMessage(`❌ ${error.message}`, "error");
  }
}

// Đăng xuất
function logout() {
  localStorage.removeItem("token");
  window.location.href = "/";
}

// Hiển thị thông báo
function showMessage(message, type = "info") {
  const messageArea = document.getElementById("messageArea");
  messageArea.innerHTML = `<div class="${type}">${message}</div>`;
  setTimeout(() => {
    messageArea.innerHTML = "";
  }, 5000);
}

// Hàm escape HTML để tránh XSS
function escapeHtml(text) {
  const map = {
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;",
  };
  return text ? text.replace(/[&<>"']/g, (m) => map[m]) : "";
}

// Đóng modal khi click bên ngoài
window.onclick = function (event) {
  const bookModal = document.getElementById("bookModal");
  const viewModal = document.getElementById("viewBookModal");

  if (event.target === bookModal) {
    closeBookModal();
  }

  if (event.target === viewModal) {
    closeViewBookModal();
  }
};

// ==================== OCR FUNCTIONS ====================

// Biến lưu kết quả OCR
let ocrResults = null;

// OCR tất cả ảnh đã upload
async function ocrAllImages() {
  const fileInput = document.getElementById("coverImagesFile");
  const files = fileInput.files;

  if (!files || files.length === 0) {
    alert("⚠️ Vui lòng chọn ít nhất một ảnh để OCR!");
    return;
  }

  const resultsSection = document.getElementById("ocrResultsSection");
  const resultsDiv = document.getElementById("ocrResults");

  // Hiển thị loading
  resultsSection.style.display = "block";

  resultsDiv.innerHTML = `
    <div style="text-align: center; padding: 20px;">
      <div class="ocr-loading"></div>
      <span>Đang xử lý OCR ${files.length} ảnh...</span>
      <p style="font-size: 12px; color: #666; margin-top: 10px;">
        Mỗi ảnh: Tesseract (~2-3s) + EasyOCR (~5-10s)
      </p>
    </div>
  `;

  try {
    const token = localStorage.getItem("token");
    if (!token) {
      alert("❌ Vui lòng đăng nhập lại!");
      window.location.href = "/";
      return;
    }

    // OCR tất cả ảnh song song với EasyOCR
    const ocrPromises = Array.from(files).map(async (file, index) => {
      const formData = new FormData();
      formData.append("coverImage", file);
      formData.append("languages", "vi,en");
      formData.append("useGPU", "false");
      formData.append("layoutType", selectedLayoutType || "standard"); // Send layout type

      const response = await fetch("/ocr/upload", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(`Ảnh ${index + 1}: ${error.message || "OCR failed"}`);
      }

      const result = await response.json();
      return { ...result, imageType: `Ảnh ${index + 1}` };
    });

    const results = await Promise.all(ocrPromises);

    // Gộp tất cả kết quả
    const combinedResult = combineOCRResults(results);
    ocrResults = combinedResult;

    displayCombinedOCRResults(results);
  } catch (error) {
    console.error("OCR Error:", error);
    resultsDiv.innerHTML = `
      <div class="error">
        <strong>❌ Lỗi OCR:</strong> ${error.message}
        <p style="margin-top: 10px; font-size: 13px;">
          Vui lòng thử lại hoặc kiểm tra:
          <br>• Ảnh rõ nét, độ phân giải tốt
          <br>• Kích thước file < 10MB
          <br>• Server đang chạy
        </p>
      </div>
    `;
  }
}

// Gộp kết quả OCR từ nhiều ảnh
function combineOCRResults(results) {
  const allText = results.map((r) => r.text || "").join("\n\n");
  const avgConfidence =
    results.reduce((sum, r) => sum + (r.confidence || 0), 0) / results.length;
  const totalTime = results.reduce(
    (sum, r) => sum + (r.processingTime || 0),
    0
  );

  // Gộp bookInfo từ tất cả ảnh
  const bookInfo = {};
  results.forEach((result) => {
    if (result.bookInfo) {
      Object.keys(result.bookInfo).forEach((key) => {
        if (result.bookInfo[key] && !bookInfo[key]) {
          bookInfo[key] = result.bookInfo[key];
        }
      });
    }
  });

  return {
    text: allText,
    confidence: avgConfidence,
    processingTime: totalTime,
    bookInfo: bookInfo,
    results: results,
  };
}

// OCR bìa trước (giữ lại cho compatibility, nhưng gọi ocrAllImages)
async function ocrFrontCover() {
  await ocrAllImages();
}

// OCR bìa sau (giữ lại cho compatibility, nhưng gọi ocrAllImages)
async function ocrBackCover() {
  await ocrAllImages();
}

// Thực hiện OCR (function cũ, giữ lại nếu cần)
async function performOCR(file, coverType) {
  const resultsSection = document.getElementById("ocrResultsSection");
  const resultsDiv = document.getElementById("ocrResults");

  // Hiển thị loading
  resultsSection.style.display = "block";
  resultsDiv.innerHTML = `
    <div style="text-align: center; padding: 20px;">
      <div class="ocr-loading"></div>
      <span>Đang xử lý OCR với ${
        coverType === "front" ? "bìa trước" : "bìa sau"
      }...</span>
      <p style="font-size: 12px; color: #666; margin-top: 10px;">
        Tesseract: ~2-3s | EasyOCR: ~5-10s (lần đầu có thể lâu hơn)
      </p>
    </div>
  `;

  try {
    const token = localStorage.getItem("token");
    if (!token) {
      alert("❌ Vui lòng đăng nhập lại!");
      window.location.href = "/";
      return;
    }

    const formData = new FormData();
    formData.append("coverImage", file);
    formData.append("engine", "compare"); // So sánh cả 2 engines
    formData.append("lang", "vie+eng");
    formData.append("languages", "vi,en");
    formData.append("useGPU", "false");

    const response = await fetch("/ocr/upload", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: formData,
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || "OCR failed");
    }

    const result = await response.json();
    ocrResults = result; // Lưu kết quả

    displayOCRResults(result, coverType);
  } catch (error) {
    console.error("OCR Error:", error);
    resultsDiv.innerHTML = `
      <div class="error">
        <strong>❌ Lỗi OCR:</strong> ${error.message}
        <p style="margin-top: 10px; font-size: 13px;">
          Vui lòng thử lại hoặc kiểm tra:
          <br>• Ảnh rõ nét, độ phân giải tốt
          <br>• Kích thước file < 10MB
          <br>• Server đang chạy
        </p>
      </div>
    `;
  }
}

// Hiển thị kết quả OCR
function displayOCRResults(result, coverType) {
  const resultsDiv = document.getElementById("ocrResults");

  let html = `<h4 style="margin-top: 0;">📸 OCR ${
    coverType === "front" ? "Bìa Trước" : "Bìa Sau"
  }</h4>`;

  // Hiển thị kết quả EasyOCR
  html += `
    <div style="background: #e8f5e9; padding: 12px; border-radius: 8px; margin-bottom: 15px; border-left: 4px solid #4caf50;">
      <strong>🤖 EasyOCR</strong>
      <p style="margin: 8px 0 0 0; font-size: 13px; color: #666;">
        Confidence: ${result.confidence?.toFixed(1) || 0}% | Thời gian: ${
    result.processingTime
  }s
      </p>
    </div>

    <div style="margin-bottom: 15px;">
      <div class="ocr-text-preview">${escapeHtml(result.text || "")}</div>
    </div>

    <p style="margin-top: 15px; font-size: 13px; color: #666;">
      💡 <strong>Lưu ý:</strong> Kết quả OCR có thể chứa lỗi. Vui lòng kiểm tra và chỉnh sửa trước khi áp dụng.
    </p>
    
    <div style="margin-top: 20px; text-align: center;">
      <button class="btn" style="background: #4caf50; color: white; padding: 10px 30px;" onclick="applyOCRResults()">
        ✅ Áp dụng kết quả vào form
      </button>
    </div>
  `;

  resultsDiv.innerHTML = html;
}

// Hiển thị kết quả OCR gộp từ nhiều ảnh
function displayCombinedOCRResults(results) {
  const resultsDiv = document.getElementById("ocrResults");

  let html = `<h4 style="margin-top: 0;">📸 Kết Quả OCR - ${results.length} Ảnh (EasyOCR)</h4>`;

  // Hiển thị thông tin sách đã trích xuất (nếu có)
  if (results.length > 0 && results[0].bookInfo) {
    const bookInfo = results[0].bookInfo;
    const hasInfo =
      bookInfo.title ||
      bookInfo.author ||
      bookInfo.publisher ||
      bookInfo.year ||
      bookInfo.isbn;

    if (hasInfo) {
      html += `
        <div style="background: #fff3cd; padding: 15px; border-radius: 8px; margin-bottom: 20px; border-left: 4px solid #ffc107;">
          <h5 style="margin-top: 0; color: #856404;">📚 Thông Tin Sách Nhận Dạng Được:</h5>
          <table style="width: 100%; font-size: 14px;">
            ${
              bookInfo.title
                ? `<tr><td style="padding: 5px; width: 120px;"><strong>📖 Tiêu đề:</strong></td><td style="padding: 5px;">${escapeHtml(
                    bookInfo.title
                  )}</td></tr>`
                : ""
            }
            ${
              bookInfo.author
                ? `<tr><td style="padding: 5px;"><strong>✍️ Tác giả:</strong></td><td style="padding: 5px;">${escapeHtml(
                    bookInfo.author
                  )}</td></tr>`
                : ""
            }
            ${
              bookInfo.publisher
                ? `<tr><td style="padding: 5px;"><strong>🏢 NXB:</strong></td><td style="padding: 5px;">${escapeHtml(
                    bookInfo.publisher
                  )}</td></tr>`
                : ""
            }
            ${
              bookInfo.year
                ? `<tr><td style="padding: 5px;"><strong>📅 Năm:</strong></td><td style="padding: 5px;">${escapeHtml(
                    bookInfo.year
                  )}</td></tr>`
                : ""
            }
            ${
              bookInfo.isbn
                ? `<tr><td style="padding: 5px;"><strong>🔢 ISBN:</strong></td><td style="padding: 5px;">${escapeHtml(
                    bookInfo.isbn
                  )}</td></tr>`
                : ""
            }
          </table>
          <p style="margin: 10px 0 0 0; font-size: 12px; color: #856404;">
            💡 <em>Kiểm tra kỹ thông tin trước khi áp dụng. Có thể chỉnh sửa sau khi điền vào form.</em>
          </p>
        </div>
      `;
    }
  }

  results.forEach((result, index) => {
    html += `
      <div style="background: #f8f9fa; padding: 15px; border-radius: 8px; margin-bottom: 20px; border: 2px solid #dee2e6;">
        <h5 style="margin-top: 0; color: #495057;">🖼️ ${result.imageType}</h5>
        
        <div style="background: #e8f5e9; padding: 12px; border-radius: 8px; margin-bottom: 15px; border-left: 4px solid #4caf50;">
          <strong>🤖 EasyOCR</strong>
          <p style="margin: 8px 0 0 0; font-size: 13px; color: #666;">
            Confidence: ${result.confidence?.toFixed(1) || 0}% | Thời gian: ${
      result.processingTime
    }s
          </p>
        </div>

        <div class="ocr-text-preview" style="max-height: 100px; overflow-y: auto;">
          ${escapeHtml(result.text.substring(0, 300))}${
      result.text.length > 300 ? "..." : ""
    }
        </div>
      </div>
    `;
  });

  // Thống kê tổng hợp
  const totalTime = results.reduce(
    (sum, r) => sum + (r.processingTime || 0),
    0
  );
  const avgConfidence =
    results.reduce((sum, r) => sum + (r.confidence || 0), 0) / results.length;

  html += `
    <div style="margin-top: 20px; padding: 15px; background: #e3f2fd; border-radius: 8px; border-left: 4px solid #2196f3;">
      <strong>📊 Tổng hợp:</strong><br>
      <div style="margin-top: 8px; font-size: 14px;">
        ✓ Số ảnh đã xử lý: ${results.length}<br>
        ✓ Tổng thời gian: ${totalTime.toFixed(1)}s<br>
        ✓ Confidence trung bình: ${avgConfidence.toFixed(1)}%
      </div>
    </div>
    
    <div style="margin-top: 20px; text-align: center;">
      <button class="btn" style="background: #4caf50; color: white; padding: 10px 30px;" onclick="applyOCRResults()">
        ✅ Áp dụng kết quả vào form
      </button>
    </div>
  `;

  resultsDiv.innerHTML = html;
}

// Áp dụng kết quả OCR vào form
function applyOCRResults() {
  if (!ocrResults) {
    alert("⚠️ Không có kết quả OCR để áp dụng!");
    return;
  }

  // Xử lý kết quả gộp hoặc đơn lẻ
  let bookInfo = ocrResults.bookInfo || {};
  let selectedText = ocrResults.text || "";

  let fieldsApplied = [];

  // Áp dụng thông tin sách với confirmation
  if (bookInfo.title) {
    const titleField = document.getElementById("bookTitle");
    if (!titleField.value || confirm(`Điền Tiêu đề: "${bookInfo.title}"?`)) {
      titleField.value = bookInfo.title;
      fieldsApplied.push("Tiêu đề");
      titleField.style.borderColor = "#4caf50";
      setTimeout(() => (titleField.style.borderColor = ""), 2000);
    }
  }

  if (bookInfo.author) {
    const authorField = document.getElementById("bookAuthor");
    if (!authorField.value || confirm(`Điền Tác giả: "${bookInfo.author}"?`)) {
      authorField.value = bookInfo.author;
      fieldsApplied.push("Tác giả");
      authorField.style.borderColor = "#4caf50";
      setTimeout(() => (authorField.style.borderColor = ""), 2000);
    }
  }

  if (bookInfo.publisher) {
    const publisherField = document.getElementById("bookPublisher");
    if (
      !publisherField.value ||
      confirm(`Điền NXB: "${bookInfo.publisher}"?`)
    ) {
      publisherField.value = bookInfo.publisher;
      fieldsApplied.push("Nhà xuất bản");
      publisherField.style.borderColor = "#4caf50";
      setTimeout(() => (publisherField.style.borderColor = ""), 2000);
    }
  }

  if (bookInfo.year) {
    const yearField = document.getElementById("bookYear");
    if (!yearField.value || confirm(`Điền Năm: "${bookInfo.year}"?`)) {
      yearField.value = bookInfo.year;
      fieldsApplied.push("Năm xuất bản");
      yearField.style.borderColor = "#4caf50";
      setTimeout(() => (yearField.style.borderColor = ""), 2000);
    }
  }

  if (bookInfo.isbn) {
    const isbnField = document.getElementById("bookISBN");
    if (!isbnField.value || confirm(`Điền ISBN: "${bookInfo.isbn}"?`)) {
      isbnField.value = bookInfo.isbn;
      fieldsApplied.push("ISBN");
      isbnField.style.borderColor = "#4caf50";
      setTimeout(() => (isbnField.style.borderColor = ""), 2000);
    }
  }

  // Áp dụng mô tả (text gộp từ tất cả ảnh)
  const descField = document.getElementById("bookDescription");
  if (selectedText) {
    if (!descField.value) {
      descField.value = selectedText;
      fieldsApplied.push("Mô tả");
    } else if (
      confirm("Bạn có muốn thay thế mô tả hiện tại bằng kết quả OCR?")
    ) {
      descField.value = selectedText;
      fieldsApplied.push("Mô tả");
    }
  }

  // Thông báo thành công
  if (fieldsApplied.length > 0) {
    showMessage(`✅ Đã áp dụng: ${fieldsApplied.join(", ")}`, "success");
  } else {
    showMessage("⚠️ Không có thông tin nào được áp dụng", "warning");
  }

  // Scroll to top để xem kết quả
  document.querySelector(".modal-content").scrollTo({
    top: 0,
    behavior: "smooth",
  });
}

// ==================== END OCR FUNCTIONS ====================
