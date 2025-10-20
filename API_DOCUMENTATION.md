# API Documentation for Frontend Team# API Documentation - WebOCR Book Management



## 📌 Base URL## 📚 Overview



```Hệ thống quản lý sách với phân quyền User/Admin và OCR.

http://localhost:3000/api

```---



## 🔐 Authentication## 🔐 Authentication



All protected endpoints require JWT token in the `Authorization` header:Tất cả API (trừ `/api/auth/register` và `/api/auth/login`) đều yêu cầu JWT token trong header:



``````

Authorization: Bearer <your_jwt_token>Authorization: Bearer <your_jwt_token>

``````



------



## 🔑 Auth Endpoints## 📋 API Endpoints



### 1. Login### 1. AUTH APIs (Public)

**POST** `/auth/login`

#### `POST /api/auth/register`

**Request Body:**

```json**Đăng ký tài khoản mới** (role mặc định: `user`)

{

  "username": "admin@example.com",**Request:**

  "password": "admin123"

}```json

```{

  "username": "string",

**Response:**  "email": "string",

```json  "password": "string (min 6 chars)",

{  "full_name": "string (optional)"

  "success": true,}

  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",```

  "user": {

    "id": "uuid",**Response:**

    "email": "admin@example.com",

    "name": "Admin User",```json

    "role": "admin",{

    "permissions": {  "success": true,

      "can_manage_users": true,  "message": "User registered successfully",

      "can_manage_books": true,  "user": {

      "can_run_ocr": true,    "id": "uuid",

      "can_delete": true    "username": "string",

    }    "email": "string",

  }    "role": "user",

}    "full_name": "string"

```  },

  "token": "jwt_token_here"

### 2. Register}

**POST** `/auth/register````



**Request Body:**---

```json

{#### `POST /api/auth/login`

  "name": "John Doe",

  "email": "john@example.com",**Đăng nhập**

  "password": "password123"

}**Request:**

```

```json

**Response:**{

```json  "username": "string (username or email)",

{  "password": "string"

  "success": true,}

  "message": "Đăng ký thành công! Bạn có thể đăng nhập ngay bây giờ."```

}

```**Response:**



### 3. Get Current User```json

**GET** `/auth/me` 🔒{

  "success": true,

**Response:**  "message": "Login successful",

```json  "user": {

{    "id": "uuid",

  "success": true,    "username": "string",

  "user": {    "email": "string",

    "id": "uuid",    "role": "user | admin",

    "email": "user@example.com",    "full_name": "string"

    "name": "User Name",  },

    "role": "user",  "token": "jwt_token_here"

    "permissions": {...},}

    "created_at": "2025-10-20T..."```

  }

}---

```

#### `GET /api/auth/me`

### 4. Logout

**POST** `/auth/logout` 🔒**Lấy thông tin user hiện tại** (Requires: Authentication)



**Response:****Headers:**

```json

{```

  "success": true,Authorization: Bearer <token>

  "message": "Đăng xuất thành công"```

}

```**Response:**



---```json

{

## 📚 Book Endpoints  "success": true,

  "user": {

### 1. Get All Books    "id": "uuid",

**GET** `/books` 🔒    "username": "string",

    "email": "string",

**Response:**    "role": "user | admin",

```json    "full_name": "string",

{    "created_at": "datetime",

  "success": true,    "last_login": "datetime"

  "books": [  }

    {}

      "id": "uuid",```

      "title": "Đắc Nhân Tâm",

      "authors": ["Dale Carnegie"],---

      "publisher": "NXB Trẻ",

      "year_published": 2020,#### `POST /api/auth/logout`

      "isbn": "978-1234567890",

      "cover_front_url": "/uploads/image.jpg",**Đăng xuất** (Requires: Authentication)

      "cover_back_url": "/uploads/image2.jpg",

      "description": "Sách hay...",Client nên xóa token sau khi nhận response.

      "approval_status": "approved",

      "created_at": "2025-10-20T..."---

    }

  ],### 2. BOOK APIs (User - Authenticated)

  "userRole": "admin"

}#### `GET /api/books`

```

**Lấy danh sách tất cả sách** (Requires: Authentication)

**Notes:**

- **User**: Only sees approved books**Headers:**

- **Admin**: Sees all books (pending/approved/rejected)

```

### 2. Get Single BookAuthorization: Bearer <token>

**GET** `/books/:id` 🔒```



**Response:****Response:**

```json

{```json

  "success": true,{

  "book": {  "success": true,

    "id": "uuid",  "books": [

    "title": "Book Title",    {

    ...      "id": "uuid",

  }      "title": "string",

}      "author": "string",

```      "publisher": "string",

      "year": "number",

### 3. Create Book      "isbn": "string",

**POST** `/books` 🔒      "cover_front_url": "string",

      "cover_back_url": "string",

**Request Body:**      "created_at": "datetime",

```json      "updated_at": "datetime",

{      "created_by_username": "string",

  "title": "Book Title",      "created_by_name": "string"

  "authors": ["Author 1", "Author 2"],    }

  "publisher": "Publisher Name",  ],

  "year_published": 2025,  "count": "number"

  "isbn": "978-1234567890",}

  "cover_front_url": "/uploads/cover.jpg",```

  "cover_inner_url": "/uploads/inner.jpg",

  "cover_back_url": "/uploads/back.jpg",---

  "description": "Book description",

  "status": "draft"#### `GET /api/books/:id`

}

```**Lấy thông tin 1 quyển sách** (Requires: Authentication)



**Response:****Response:**

```json

{```json

  "success": true,{

  "message": "Sách đã được gửi và đang chờ Admin phê duyệt",  "success": true,

  "bookId": "uuid"  "book": {

}    "id": "uuid",

```    "title": "string",

    "author": "string",

**Notes:**    ...

- **User**: Creates book with `approval_status = pending`  }

- **Admin**: Creates book with `approval_status = approved`}

```

### 4. Update Book

**PUT** `/books/:id` 🔒 **[Admin Only]**---



**Request Body:** Same as Create Book#### `POST /api/books`



**Response:****Thêm sách mới** (Requires: Authentication)

```json

{**Headers:**

  "success": true,

  "message": "Cập nhật sách thành công"```

}Authorization: Bearer <token>

```Content-Type: application/json

```

### 5. Delete Book

**DELETE** `/books/:id` 🔒 **[Admin Only]****Request:**



**Response:**```json

```json{

{  "title": "string (required)",

  "success": true,  "author": "string",

  "message": "Xóa sách thành công"  "publisher": "string",

}  "year": "number",

```  "isbn": "string",

  "cover_front_url": "string",

### 6. Approve Book  "cover_back_url": "string"

**PUT** `/books/:id/approve` 🔒 **[Admin Only]**}

```

**Response:**

```json**Response:**

{

  "success": true,```json

  "message": "Phê duyệt sách thành công"{

}  "success": true,

```  "message": "Book added successfully",

  "book": { ...book_data }

### 7. Reject Book}

**PUT** `/books/:id/reject` 🔒 **[Admin Only]**```



**Request Body:**---

```json

{#### `GET /api/books/search?q=keyword`

  "reason": "Không đạt yêu cầu về chất lượng"

}**Tìm kiếm sách** (Requires: Authentication)

```

**Query Parameters:**

**Response:**

```json- `q`: Từ khóa tìm kiếm (title, author, publisher, isbn)

{

  "success": true,**Response:**

  "message": "Từ chối sách thành công"

}```json

```{

  "success": true,

---  "books": [...],

  "count": "number"

## 👤 Profile Endpoints}

```

### 1. Get User Stats

**GET** `/profile/stats` 🔒---



**Response:**### 3. ADMIN APIs (Admin Only)

```json

{#### `GET /api/admin/books`

  "success": true,

  "total": 10,**Lấy danh sách sách (admin view)** (Requires: Admin role)

  "approved": 7,

  "pending": 3Same as `/api/books` but admin only.

}

```---



### 2. Update Profile#### `PUT /api/admin/books/:id`

**PUT** `/profile/update` 🔒

**Cập nhật thông tin sách** (Requires: Admin role)

**Request Body:**

```json**Headers:**

{

  "name": "New Name",```

  "phone": "0123456789",Authorization: Bearer <token>

  "address": "123 Street, City"Content-Type: application/json

}```

```

**Request:**

**Response:**

```json```json

{{

  "success": true,  "title": "string",

  "message": "Cập nhật thông tin thành công"  "author": "string",

}  "publisher": "string",

```  "year": "number",

  "isbn": "string",

### 3. Change Password  "cover_front_url": "string",

**PUT** `/profile/change-password` 🔒  "cover_back_url": "string"

}

**Request Body:**```

```json

{**Response:**

  "currentPassword": "oldpass123",

  "newPassword": "newpass456"```json

}{

```  "success": true,

  "message": "Book updated successfully",

**Response:**  "book": { ...updated_book }

```json}

{```

  "success": true,

  "message": "Đổi mật khẩu thành công"---

}

```#### `DELETE /api/admin/books/:id`



---**Xóa sách** (Requires: Admin role)



## 👥 User Management Endpoints (Admin Only)**Headers:**



### 1. Get All Users```

**GET** `/admin/users` 🔒 **[Admin Only]**Authorization: Bearer <token>

```

**Response:**

```json**Response:**

{

  "success": true,```json

  "users": [{

    {  "success": true,

      "id": "uuid",  "message": "Book deleted successfully"

      "email": "user@example.com",}

      "name": "User Name",```

      "role": "user",

      "created_at": "2025-10-20T..."---

    }

  ]#### `GET /api/admin/stats`

}

```**Lấy thống kê hệ thống** (Requires: Admin role)



### 2. Change User Role**Response:**

**PUT** `/admin/users/:id/role` 🔒 **[Admin Only]**

```json

**Request Body:**{

```json  "success": true,

{  "stats": {

  "role": "admin"    "total_books": "number",

}    "total_users": "number",

```    "total_admins": "number",

    "books_this_week": "number",

**Response:**    "books_this_month": "number"

```json  },

{  "top_contributors": [

  "success": true,    {

  "message": "Cập nhật role thành công"      "username": "string",

}      "full_name": "string",

```      "book_count": "number"

    }

### 3. Delete User  ]

**DELETE** `/admin/users/:id` 🔒 **[Admin Only]**}

```

**Response:**

```json---

{

  "success": true,### 4. OCR APIs (Authenticated)

  "message": "Xóa user thành công"

}#### `POST /api/ocr/upload`

```

**OCR ảnh bìa sách** (Requires: Authentication)

### 4. Reset User Password

**PUT** `/admin/users/:id/reset-password` 🔒 **[Admin Only]****Headers:**



**Request Body:**```

```jsonAuthorization: Bearer <token>

{Content-Type: multipart/form-data

  "newPassword": "newpass123"```

}

```**Form Data:**



**Response:**- `coverImage`: File (image)

```json- `languages`: String (comma-separated, e.g., "vi,en")

{- `useGPU`: String ("true" | "false")

  "success": true,- `layoutType`: String ("standard" | "author-first" | "title-only" | "full-info")

  "message": "Reset password thành công"

}**Response:**

```

```json

---{

  "success": true,

## 🖼️ OCR Endpoints  "text": "OCR text output",

  "confidence": "number",

### 1. Check OCR Status  "processingTime": "number",

**GET** `/ocr/status` 🔒  "bookInfo": {

    "title": "string",

**Response:**    "author": "string",

```json    "publisher": "string",

{    "year": "string",

  "easyocr": "available",    "isbn": "string"

  "tesseract": "not available"  },

}  "fileInfo": { ... }

```}

```

### 2. Process Image with EasyOCR

**POST** `/ocr/easyocr` 🔒---



**Request Body:**## 🔒 Role-Based Access Control

```json

{### User Role (`user`):

  "imagePath": "/uploads/image.jpg",

  "languages": ["vi", "en"]- ✅ View all books

}- ✅ Add new books

```- ✅ Search books

- ✅ Use OCR

**Response:**- ❌ Edit books (not own)

```json- ❌ Delete books

{- ❌ View statistics

  "success": true,

  "text": "Extracted text from image",### Admin Role (`admin`):

  "lines": ["Line 1", "Line 2", "Line 3"]

}- ✅ All user permissions

```- ✅ Edit any book

- ✅ Delete any book

### 3. Upload and Process Cover Image- ✅ View statistics

**POST** `/ocr/process-upload`- ✅ Full system access



**Request:** `multipart/form-data`---

- `coverImage`: Image file (max 10MB)

- `layoutType`: "author-first" | "title-only" | "simple"## 🚀 Quick Start



**Response:**### 1. Register

```json

{```bash

  "success": true,curl -X POST http://localhost:3000/api/auth/register \

  "extractedInfo": {  -H "Content-Type: application/json" \

    "title": "Book Title",  -d '{

    "author": "Author Name",    "username": "testuser",

    "publisher": "Publisher"    "email": "test@example.com",

  },    "password": "password123",

  "coverUrl": "/uploads/cover-12345.jpg",    "full_name": "Test User"

  "fullText": "OCR extracted text..."  }'

}```

```

### 2. Login

---

```bash

## 🔒 Roles & Permissionscurl -X POST http://localhost:3000/api/auth/login \

  -H "Content-Type: application/json" \

| Role  | View Books | Create Books | Edit Books | Delete Books | Approve Books | Manage Users |  -d '{

|-------|------------|--------------|------------|--------------|---------------|--------------|    "username": "testuser",

| User  | ✅ (approved only) | ✅ (pending) | ❌ | ❌ | ❌ | ❌ |    "password": "password123"

| Admin | ✅ (all) | ✅ (approved) | ✅ | ✅ | ✅ | ✅ |  }'

```

---

Save the `token` from response.

## ❌ Error Responses

### 3. Get Books (with token)

All errors follow this format:

```bash

```jsoncurl -X GET http://localhost:3000/api/books \

{  -H "Authorization: Bearer <your_token>"

  "success": false,```

  "error": "Error message here"

}### 4. Add Book (with token)

```

```bash

**Common HTTP Status Codes:**curl -X POST http://localhost:3000/api/books \

- `400` - Bad Request (missing/invalid parameters)  -H "Authorization: Bearer <your_token>" \

- `401` - Unauthorized (no token or invalid token)  -H "Content-Type: application/json" \

- `403` - Forbidden (insufficient permissions)  -d '{

- `404` - Not Found (resource doesn't exist)    "title": "Đắc Nhân Tâm",

- `409` - Conflict (e.g., email already exists)    "author": "Dale Carnegie",

- `500` - Internal Server Error    "publisher": "NXB Trẻ"

  }'

---```



## 📝 Example: Complete Login Flow---



```javascript## 📝 Error Responses

// 1. Login

const loginResponse = await fetch('http://localhost:3000/api/auth/login', {### 400 Bad Request

  method: 'POST',

  headers: { 'Content-Type': 'application/json' },```json

  body: JSON.stringify({{

    username: 'admin@example.com',  "success": false,

    password: 'admin123'  "error": "Error message"

  })}

});```



const { token, user } = await loginResponse.json();### 401 Unauthorized



// 2. Save token```json

localStorage.setItem('token', token);{

localStorage.setItem('user', JSON.stringify(user));  "success": false,

  "error": "No token provided. Please login first."

// 3. Use token for protected endpoints}

const booksResponse = await fetch('http://localhost:3000/api/books', {```

  headers: {

    'Authorization': `Bearer ${token}`### 403 Forbidden

  }

});```json

{

const { books } = await booksResponse.json();  "success": false,

```  "error": "Access denied. Required role: admin"

}

---```



## 🚀 Testing with cURL### 404 Not Found



```bash```json

# Login{

curl -X POST http://localhost:3000/api/auth/login \  "success": false,

  -H "Content-Type: application/json" \  "error": "Resource not found"

  -d '{"username":"admin@example.com","password":"admin123"}'}

```

# Get books (with token)

curl http://localhost:3000/api/books \### 500 Internal Server Error

  -H "Authorization: Bearer YOUR_TOKEN_HERE"

```json

# Create book{

curl -X POST http://localhost:3000/api/books \  "success": false,

  -H "Content-Type: application/json" \  "error": "Internal server error message"

  -H "Authorization: Bearer YOUR_TOKEN_HERE" \}

  -d '{"title":"Test Book","authors":["Author"]}'```

```

---

---

## 🔑 Default Accounts

## 📞 Support

### Admin Account:

- **Backend Team Lead:** [Your Name]

- **GitHub Issues:** [Your Repo]- Username: `admin`

- **Documentation:** See `DOCUMENTATION.md` for more details- Password: `admin123`

- Role: `admin`

**Last Updated:** October 20, 2025

### User Account:

- Username: `user`
- Password: `user123`
- Role: `user`

---

## 📦 JWT Token

Token expires in: **24 hours** (configurable in .env)

Token payload:

```json
{
  "id": "user_uuid",
  "username": "string",
  "role": "user | admin",
  "iat": "timestamp",
  "exp": "timestamp"
}
```

---

## 🛠️ Environment Variables

Create `.env` file:

```env
PORT=3000
JWT_SECRET=your-super-secret-key-change-this
JWT_EXPIRES_IN=24h
```

---

**🎉 Complete API Documentation!**
