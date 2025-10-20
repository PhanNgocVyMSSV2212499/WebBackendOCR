# 🚀 Hướng Dẫn Đưa Project Lên GitHub

## 📋 Checklist Trước Khi Push

### ✅ 1. Kiểm Tra File Nhạy Cảm

**ĐÃ HOÀN THÀNH:**
- ✅ `.env` đã được thêm vào `.gitignore`
- ✅ Đã tạo `.env.example` (template không chứa thông tin nhạy cảm)
- ✅ File `node_modules/` đã được ignore
- ✅ File upload `public/uploads/*` đã được ignore

**⚠️ QUAN TRỌNG:**
- ❌ **KHÔNG BAO GIỜ** commit file `.env` (chứa password database)
- ❌ **KHÔNG BAO GIỜ** commit `node_modules/`
- ❌ **KHÔNG BAO GIỜ** commit file uploads của user

### ✅ 2. Chuẩn Bị Documentation

**ĐÃ CÓ:**
- ✅ `README.md` - Tổng quan project
- ✅ `API_DOCUMENTATION.md` - API reference
- ✅ `DOCUMENTATION.md` - Tài liệu hệ thống
- ✅ `LICENSE` - MIT License
- ✅ `.env.example` - Template environment variables

### ✅ 3. Clean Up Code

**ĐÃ LÀM:**
- ✅ Xóa file không cần thiết (SQL files cũ)
- ✅ Backup code cũ (`server_old_backup.js`)
- ✅ Code đã refactor sang MVC
- ✅ Không còn lỗi nghiêm trọng

---

## 🔧 Các Bước Đưa Lên GitHub

### **Bước 1: Khởi Tạo Git (Nếu Chưa Có)**

```bash
# Di chuyển vào thư mục project
cd D:\Nam4HK1\DoAnChuyenNganh\WebOCR

# Khởi tạo git repository
git init

# Kiểm tra status
git status
```

### **Bước 2: Kiểm Tra .gitignore**

```bash
# Xem file .gitignore
cat .gitignore

# Đảm bảo có các dòng này:
# .env
# node_modules/
# public/uploads/*
```

### **Bước 3: Add Files**

```bash
# Thêm TẤT CẢ files (trừ những file trong .gitignore)
git add .

# Hoặc add từng file cụ thể (an toàn hơn)
git add server.js
git add controllers/
git add routes/
git add middleware/
git add public/
git add package.json
git add .env.example
git add README.md
git add LICENSE

# Kiểm tra files đã add
git status
```

**⚠️ KIỂM TRA QUAN TRỌNG:**
```bash
# XEM file .env có bị add nhầm không
git status | grep .env

# Nếu thấy ".env" (không phải .env.example) → XÓA NGAY!
git reset .env
```

### **Bước 4: Commit**

```bash
# Commit với message rõ ràng
git commit -m "Initial commit: WebOCR v2.0 - MVC architecture"

# Hoặc commit chi tiết hơn
git commit -m "feat: WebOCR v2.0 with MVC refactor

- Refactored monolithic server to MVC structure
- Added controllers, routes, middleware separation
- Fixed admin delete bug
- Added upload endpoint
- Simplified to 2 roles (admin, user)
- Complete API documentation"
```

### **Bước 5: Tạo Repository Trên GitHub**

1. Mở https://github.com
2. Click nút **"+"** góc trên bên phải → **"New repository"**
3. Điền thông tin:
   - **Repository name:** `WebOCR` hoặc `BookManagementOCR`
   - **Description:** "Web-based book management system with OCR using EasyOCR"
   - **Public** hoặc **Private** (tùy bạn)
   - ❌ **KHÔNG CHỌN** "Initialize with README" (vì đã có rồi)
4. Click **"Create repository"**

### **Bước 6: Link Remote Repository**

GitHub sẽ cho bạn URL, ví dụ:
```
https://github.com/PhanNgocVyMSSV2212499/WebOCR.git
```

Chạy lệnh:
```bash
# Link remote repository
git remote add origin https://github.com/PhanNgocVyMSSV2212499/WebOCR.git

# Kiểm tra remote
git remote -v
```

### **Bước 7: Push Lên GitHub**

```bash
# Push lần đầu
git branch -M main
git push -u origin main

# Nhập username và password GitHub
# (Nếu dùng HTTPS, cần Personal Access Token thay vì password)
```

**⚠️ Nếu bị lỗi authentication:**
1. Vào GitHub Settings → Developer settings → Personal access tokens
2. Tạo token mới với quyền `repo`
3. Dùng token làm password khi push

---

## 🔒 BẢO MẬT - KIỂM TRA CUỐI CÙNG

### ❌ File KHÔNG được commit:

```bash
# Kiểm tra file .env có bị push nhầm không
git ls-files | grep .env

# Nếu thấy ".env" (không phải .env.example) → ĐÃ BỊ PUSH NHẦM!
```

### ✅ Cách xóa file nhạy cảm đã push nhầm:

```bash
# Xóa file khỏi git (nhưng giữ lại trên máy local)
git rm --cached .env

# Commit
git commit -m "Remove sensitive .env file"

# Push lại
git push origin main
```

### 🔐 Thay đổi mật khẩu nếu đã push nhầm:

1. **Đổi mật khẩu database ngay lập tức**
2. **Đổi JWT_SECRET**
3. **Xóa history Git (nếu cần):**

```bash
# Tạo branch mới hoàn toàn
git checkout --orphan new-main
git add .
git commit -m "Initial commit (cleaned)"
git branch -D main
git branch -m main
git push -f origin main
```

---

## 📝 Sau Khi Push

### 1. Cập Nhật README.md Trên GitHub

Sửa các link và thông tin:
- ✅ Repository URL
- ✅ Clone command
- ✅ Contact info
- ✅ Badge status (nếu có CI/CD)

### 2. Thêm GitHub Topics

Vào Settings → Topics, thêm:
- `nodejs`
- `expressjs`
- `sql-server`
- `ocr`
- `easyocr`
- `book-management`
- `jwt-authentication`

### 3. Tạo Releases

1. Vào tab **Releases**
2. Click **"Create a new release"**
3. Tag: `v2.0.0`
4. Title: `WebOCR v2.0 - MVC Refactor`
5. Description: Copy nội dung từ `FINAL_CHECK.md`

### 4. Enable GitHub Pages (Optional)

Nếu muốn host documentation online:
1. Settings → Pages
2. Source: `main` branch, `/docs` folder
3. Tạo folder `docs/` và copy markdown files vào

---

## 🔄 Workflow Sau Này

### Thêm thay đổi mới:

```bash
# 1. Kiểm tra status
git status

# 2. Add files
git add .

# 3. Commit
git commit -m "fix: description of changes"

# 4. Push
git push origin main
```

### Các loại commit message:

- `feat:` - Tính năng mới
- `fix:` - Sửa lỗi
- `docs:` - Cập nhật documentation
- `style:` - Format code (không thay đổi logic)
- `refactor:` - Refactor code
- `test:` - Thêm tests
- `chore:` - Cập nhật dependencies, config

---

## ✅ Checklist Cuối Cùng

Trước khi push, kiểm tra:

- [ ] File `.env` KHÔNG có trong git
- [ ] File `.env.example` ĐÃ được add
- [ ] `node_modules/` KHÔNG có trong git
- [ ] `public/uploads/` KHÔNG có ảnh user
- [ ] README.md đã cập nhật đầy đủ
- [ ] LICENSE file đã có
- [ ] Không có password/secret trong code
- [ ] `.gitignore` đã cấu hình đúng
- [ ] Code đã chạy thử trên local
- [ ] Documentation đã hoàn chỉnh

---

## 🎉 HOÀN TẤT!

Sau khi push thành công, project của bạn sẽ có tại:
```
https://github.com/PhanNgocVyMSSV2212499/WebOCR
```

**Chia sẻ link này với:**
- 👨‍🏫 Giáo viên
- 👥 Bạn bè
- 💼 Nhà tuyển dụng (trong CV)

**Nhớ thêm vào CV:**
```
📚 WebOCR - Book Management System
- Built with Node.js, Express, SQL Server
- OCR integration with EasyOCR
- MVC architecture, JWT authentication
- GitHub: github.com/PhanNgocVyMSSV2212499/WebOCR
```

---

**Good luck! 🚀**
