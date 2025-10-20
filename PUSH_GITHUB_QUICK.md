# ✅ CHUẨN BỊ PUSH LÊN GITHUB - TÓM TẮT NHANH

## 🎯 BƯỚC 1: KIỂM TRA BẢO MẬT (QUAN TRỌNG NHẤT!)

### ⚠️ File TUYỆT ĐỐI KHÔNG được push:
```
❌ .env (chứa password database)
❌ node_modules/ (quá lớn)
❌ public/uploads/* (ảnh người dùng)
```

### ✅ Đảm bảo .gitignore có:
```
.env
node_modules/
public/uploads/*
```

---

## 🚀 BƯỚC 2: LỆNH PUSH (Copy & Paste)

### **A. Lần đầu tiên:**

```bash
# Di chuyển vào thư mục project
cd D:\Nam4HK1\DoAnChuyenNganh\WebOCR

# Khởi tạo Git (nếu chưa có)
git init

# Thêm files
git add .

# Commit
git commit -m "Initial commit: WebOCR v2.0 - MVC architecture"

# Tạo repository trên GitHub rồi link vào (thay URL của bạn)
git remote add origin https://github.com/PhanNgocVyMSSV2212499/WebOCR.git

# Push
git branch -M main
git push -u origin main
```

### **B. Cập nhật sau này:**

```bash
git add .
git commit -m "fix: mô tả thay đổi"
git push origin main
```

---

## 📋 BƯỚC 3: TẠO REPOSITORY TRÊN GITHUB

1. Vào https://github.com
2. Click **"+ New repository"**
3. Điền:
   - Name: `WebOCR`
   - Description: "Book management system with OCR"
   - **❌ KHÔNG CHỌN "Initialize with README"**
4. Click **"Create repository"**
5. Copy URL: `https://github.com/YourUsername/WebOCR.git`

---

## ⚠️ BƯỚC 4: KIỂM TRA SAU KHI PUSH

```bash
# Xem file nào đã được push
git ls-files

# Nếu thấy ".env" → XÓA NGAY!
git rm --cached .env
git commit -m "Remove sensitive .env file"
git push origin main

# ĐỔI PASSWORD DATABASE NGAY!
```

---

## 📁 Files Đã Chuẩn Bị:

### ✅ Documentation:
- `README.md` - Tổng quan project
- `API_DOCUMENTATION.md` - API reference
- `DOCUMENTATION.md` - Tài liệu hệ thống  
- `GITHUB_GUIDE.md` - Hướng dẫn chi tiết
- `LICENSE` - MIT License

### ✅ Config:
- `.env.example` - Template (không chứa password)
- `.gitignore` - Ignore sensitive files
- `package.json` - Dependencies

### ✅ Code:
- `server.js` - Main server (MVC)
- `controllers/` - Business logic
- `routes/` - API endpoints
- `middleware/` - Authentication
- `public/` - Frontend

---

## 🎯 CHECKLIST CUỐI:

- [ ] File `.env` có trong `.gitignore`
- [ ] Đã tạo `.env.example` (không có password)
- [ ] `node_modules/` có trong `.gitignore`
- [ ] Đã commit code
- [ ] Đã tạo repository trên GitHub
- [ ] Đã link remote origin
- [ ] Đã push thành công
- [ ] Kiểm tra lại không có file nhạy cảm

---

## 📞 NẾU GẶP VẤN ĐỀ:

### Lỗi: "failed to push"
```bash
git pull origin main --rebase
git push origin main
```

### Lỗi: "authentication failed"
- Tạo Personal Access Token trên GitHub
- Settings → Developer settings → Tokens
- Dùng token làm password

### Push nhầm file .env
```bash
git rm --cached .env
git commit -m "Remove .env"
git push origin main
# ĐỔI PASSWORD NGAY!
```

---

## 🎉 SAU KHI HOÀN TẤT:

**Repository của bạn:**
```
https://github.com/PhanNgocVyMSSV2212499/WebOCR
```

**Clone lại để test:**
```bash
git clone https://github.com/PhanNgocVyMSSV2212499/WebOCR.git
cd WebOCR
npm install
# Tạo .env từ .env.example
npm start
```

**Chia sẻ project:**
- 📧 Email giáo viên
- 💼 Thêm vào CV
- 🌐 Share link GitHub

---

**🔥 LƯU Ý QUAN TRỌNG:**

1. **ĐỔI PASSWORD** trong `.env` trước khi push
2. Hoặc dùng password test, không dùng password thật
3. **KIỂM TRA KỸ** file đã push (git ls-files)
4. Nếu push nhầm → XÓA NGAY và ĐỔI PASSWORD

---

**Good luck! 🚀**

*Mọi thắc mắc xem chi tiết trong: `GITHUB_GUIDE.md`*
