// Paste vào Console tab trong F12
const token = localStorage.getItem("token");
const decoded = JSON.parse(atob(token.split('.')[1]));
console.log("Token payload:", decoded);# 📚 WebOCR - Book Management System

Hệ thống quản lý sách với tính năng OCR nhận dạng bìa sách tự động.

**Version:** 2.0 | **Updated:** October 2025

> 📖 **Xem tài liệu đầy đủ:** [DOCUMENTATION.md](DOCUMENTATION.md)

## 🚀 Cấu trúc đơn giản

```
WebOCR/
├── server.js              # Backend server duy nhất
├── db.js                  # Kết nối SQL Server
├── public/                # Frontend HTML thuần
│   ├── login.html        # Trang đăng nhập
│   ├── dashboard.html    # Trang dashboard
│   └── uploads/          # Thư mục lưu ảnh
├── moduleOCR/            # Module OCR
├── moduleAuth/           # Module xác thực
└── moduleBook/           # Module quản lý sách
```

## 📦 Yêu cầu

- Node.js v16+
- SQL Server
- Python 3.8+ (cho OCR)
- EasyOCR library

## ⚙️ Cài đặt

1. **Cài đặt dependencies:**

```bash
npm install
```

2. **Cấu hình database:**

- Tạo database `OCR_Book_Manager`
- Chạy script: `reset_database_clean.sql`

3. **Cấu hình môi trường (.env):**

```
DB_SERVER=your_server
DB_NAME=OCR_Book_Manager
DB_USER=sa
DB_PASSWORD=your_password
JWT_SECRET=your_secret_key
```

## 🎯 Khởi động

**Chỉ cần 1 lệnh:**

```bash
node server.js
```

Server chạy tại: http://localhost:3000

## 👤 Tài khoản demo

- **Admin**: `admin` / `admin123`
- **User**: `user` / `user123`

## 📚 Tính năng

### Người dùng thường (User)

- ✅ Đăng nhập / Đăng ký
- ✅ Xem danh sách sách
- ✅ Thêm sách mới
- ✅ OCR nhận dạng bìa sách
- ✅ Upload ảnh

### Quản trị viên (Admin)

- ✅ Tất cả quyền của User
- ✅ Sửa thông tin sách
- ✅ Xóa sách
- ✅ Xem thống kê

## 🗄️ Cấu trúc Database

### Users Table

- `id` - UNIQUEIDENTIFIER (PK)
- `username` - NVARCHAR(50) UNIQUE
- `email` - NVARCHAR(100) UNIQUE
- `password_hash` - NVARCHAR(255)
- `role` - NVARCHAR(20) (admin/user)
- `created_at` - DATETIME

### Books Table

- `id` - INT IDENTITY (PK)
- `title` - NVARCHAR(255)
- `author` - NVARCHAR(255)
- `publisher` - NVARCHAR(255)
- `published_year` - INT
- `isbn` - NVARCHAR(50)
- `cover_image_url` - NVARCHAR(500)
- `created_at` - DATETIME

## 🔌 API Endpoints

### Authentication

- `POST /api/auth/login` - Đăng nhập
- `POST /api/auth/register` - Đăng ký
- `GET /api/auth/me` - Lấy thông tin user
- `POST /api/auth/logout` - Đăng xuất

### Books (User)

- `GET /api/books` - Lấy danh sách sách
- `POST /api/books` - Thêm sách mới

### Admin

- `GET /api/admin/books` - Lấy danh sách sách (admin)
- `PUT /api/admin/books/:id` - Cập nhật sách
- `DELETE /api/admin/books/:id` - Xóa sách
- `GET /api/admin/stats` - Thống kê

### OCR

- `POST /upload` - Upload ảnh
- `POST /ocr/easyocr` - Nhận dạng OCR
- `GET /ocr/status` - Trạng thái OCR

## 🛠️ Công nghệ sử dụng

**Backend:**

- Node.js + Express.js
- SQL Server (mssql)
- JWT Authentication
- bcrypt

**Frontend:**

- HTML5 + CSS3 + JavaScript
- Fetch API
- Local Storage

**OCR:**

- Python + EasyOCR
- OpenCV (preprocessing)

## ✨ Tính Năng Mới v2.0

- ✅ **Approval System:** Admin phê duyệt sách của User
- ✅ **User Management:** Admin quản lý users, đổi role
- ✅ **Smart OCR:** Tự động trích xuất Title, Author, Publisher, Year, ISBN
- ✅ **Layout Templates:** 3 mẫu bố cục (Standard/Side-by-Side/Grid)
- ✅ **Vietnamese Search:** Tìm kiếm không dấu
- ✅ **Performance:** OCR nhanh hơn 10x (0.5s vs 5s)

## 📖 Tài Liệu

Xem chi tiết đầy đủ tại: **[DOCUMENTATION.md](DOCUMENTATION.md)**

Bao gồm:

- 🚀 Quick Start Guide (5 phút cài đặt)
- 🔌 API Reference đầy đủ
- 🗄️ Database Schema
- 🔐 Authentication & Authorization
- 🔍 OCR Integration
- ⚡ Performance Optimization
- 🐛 Troubleshooting Guide

## 🔒 Bảo Mật

- Password hashing với bcrypt (salt rounds: 10)
- JWT authentication (24h expiry)
- Role-based access control (RBAC)
- SQL injection prevention (parameterized queries)
- XSS prevention (HTML escaping)

## 📄 License

MIT License

---

**Made with ❤️ by PhanNgocVy**
