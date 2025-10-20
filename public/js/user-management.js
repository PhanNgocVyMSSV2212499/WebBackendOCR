// User Management JavaScript

let allUsers = [];
let allRoles = [];
let selectedUserId = null;

// Check authentication
document.addEventListener("DOMContentLoaded", async () => {
  const token = localStorage.getItem("token");
  if (!token) {
    window.location.href = "/login.html";
    return;
  }

  try {
    const response = await fetch("/api/auth/me", {
      headers: { Authorization: `Bearer ${token}` },
    });

    if (!response.ok) throw new Error("Invalid token");

    const data = await response.json();
    if (!data.success || data.user.role !== "admin") {
      alert("⛔ Chỉ Admin mới có quyền truy cập trang này");
      window.location.href = "/dashboard.html";
      return;
    }

    document.getElementById("adminName").textContent = `👑 ${data.user.name}`;

    // Load data
    await Promise.all([loadUsers(), loadRoles()]);
  } catch (err) {
    console.error("Authentication error:", err);
    localStorage.clear();
    window.location.href = "/login.html";
  }
});

// Load all users
async function loadUsers() {
  try {
    const token = localStorage.getItem("token");
    const response = await fetch("/api/admin/users", {
      headers: { Authorization: `Bearer ${token}` },
    });

    if (!response.ok) throw new Error("Failed to load users");

    const data = await response.json();
    allUsers = data.users || [];
    renderUsers();
  } catch (err) {
    console.error("Load users error:", err);
    showMessage("❌ Không thể tải danh sách user", "error");
  }
}

// Load all roles
async function loadRoles() {
  try {
    const token = localStorage.getItem("token");
    const response = await fetch("/api/admin/users/roles", {
      headers: { Authorization: `Bearer ${token}` },
    });

    if (!response.ok) throw new Error("Failed to load roles");

    const data = await response.json();
    allRoles = data.roles || [];
    populateRoleSelects();
  } catch (err) {
    console.error("Load roles error:", err);
  }
}

// Render users table
function renderUsers() {
  const tbody = document.getElementById("usersTableBody");

  if (allUsers.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="5" style="text-align: center; padding: 2rem; color: #999;">
          Chưa có user nào
        </td>
      </tr>
    `;
    return;
  }

  tbody.innerHTML = allUsers
    .map(
      (user) => `
    <tr>
      <td>${user.email}</td>
      <td>${user.name}</td>
      <td><span class="role-badge ${user.role}">${user.role}</span></td>
      <td>${new Date(user.created_at).toLocaleDateString("vi-VN")}</td>
      <td>
        <div class="action-buttons">
          <button class="btn btn-warning btn-small" onclick="openChangeRoleModal('${
            user.id
          }')">
            🔄 Đổi role
          </button>
          <button class="btn btn-primary btn-small" onclick="openResetPasswordModal('${
            user.id
          }')">
            🔑 Reset PW
          </button>
          <button class="btn btn-danger btn-small" onclick="deleteUser('${
            user.id
          }')">
            🗑️ Xóa
          </button>
        </div>
      </td>
    </tr>
  `
    )
    .join("");
}

// Populate role select dropdowns
function populateRoleSelects() {
  const changeRoleSelect = document.getElementById("changeRoleSelect");
  const createUserRole = document.getElementById("createUserRole");

  const options = allRoles
    .map(
      (role) => `
    <option value="${role.id}">${role.name}</option>
  `
    )
    .join("");

  changeRoleSelect.innerHTML = options;
  createUserRole.innerHTML = options;
}

// Open change role modal
function openChangeRoleModal(userId) {
  const user = allUsers.find((u) => u.id === userId);
  if (!user) return;

  selectedUserId = userId;
  document.getElementById("changeRoleUserEmail").value = user.email;
  document.getElementById("changeRoleSelect").value = user.role_id;
  document.getElementById("changeRoleModal").style.display = "block";
}

// Close change role modal
function closeChangeRoleModal() {
  document.getElementById("changeRoleModal").style.display = "none";
  selectedUserId = null;
}

// Submit change role
async function submitChangeRole() {
  const roleId = document.getElementById("changeRoleSelect").value;

  try {
    const token = localStorage.getItem("token");
    const response = await fetch(`/api/admin/users/${selectedUserId}/role`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ roleId }),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Failed to change role");
    }

    showMessage(`✅ ${data.message}`, "success");
    closeChangeRoleModal();
    await loadUsers();
  } catch (err) {
    console.error("Change role error:", err);
    showMessage(`❌ ${err.message}`, "error");
  }
}

// Open create user modal
function openCreateUserModal() {
  document.getElementById("createUserEmail").value = "";
  document.getElementById("createUserName").value = "";
  document.getElementById("createUserPassword").value = "";
  document.getElementById("createUserModal").style.display = "block";
}

// Close create user modal
function closeCreateUserModal() {
  document.getElementById("createUserModal").style.display = "none";
}

// Submit create user
async function submitCreateUser() {
  const email = document.getElementById("createUserEmail").value.trim();
  const name = document.getElementById("createUserName").value.trim();
  const password = document.getElementById("createUserPassword").value;
  const roleId = document.getElementById("createUserRole").value;

  if (!email || !name || !password) {
    showMessage("❌ Vui lòng điền đầy đủ thông tin", "error");
    return;
  }

  try {
    const token = localStorage.getItem("token");
    const response = await fetch("/api/admin/users", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ email, name, password, roleId }),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Failed to create user");
    }

    showMessage(`✅ ${data.message}`, "success");
    closeCreateUserModal();
    await loadUsers();
  } catch (err) {
    console.error("Create user error:", err);
    showMessage(`❌ ${err.message}`, "error");
  }
}

// Open reset password modal
function openResetPasswordModal(userId) {
  const user = allUsers.find((u) => u.id === userId);
  if (!user) return;

  selectedUserId = userId;
  document.getElementById("resetPasswordUserEmail").value = user.email;
  document.getElementById("resetPasswordNew").value = "";
  document.getElementById("resetPasswordModal").style.display = "block";
}

// Close reset password modal
function closeResetPasswordModal() {
  document.getElementById("resetPasswordModal").style.display = "none";
  selectedUserId = null;
}

// Submit reset password
async function submitResetPassword() {
  const newPassword = document.getElementById("resetPasswordNew").value;

  if (!newPassword || newPassword.length < 6) {
    showMessage("❌ Mật khẩu phải có ít nhất 6 ký tự", "error");
    return;
  }

  try {
    const token = localStorage.getItem("token");
    const response = await fetch(
      `/api/admin/users/${selectedUserId}/password`,
      {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ newPassword }),
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Failed to reset password");
    }

    showMessage(`✅ ${data.message}`, "success");
    closeResetPasswordModal();
  } catch (err) {
    console.error("Reset password error:", err);
    showMessage(`❌ ${err.message}`, "error");
  }
}

// Delete user
async function deleteUser(userId) {
  const user = allUsers.find((u) => u.id === userId);
  if (!user) return;

  if (!confirm(`Bạn có chắc chắn muốn xóa user ${user.email}?`)) {
    return;
  }

  try {
    const token = localStorage.getItem("token");
    const response = await fetch(`/api/admin/users/${userId}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token}` },
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Failed to delete user");
    }

    showMessage(`✅ ${data.message}`, "success");
    await loadUsers();
  } catch (err) {
    console.error("Delete user error:", err);
    showMessage(`❌ ${err.message}`, "error");
  }
}

// Show message
function showMessage(message, type = "info") {
  const messageArea = document.getElementById("messageArea");
  messageArea.innerHTML = `<div class="message ${type}">${message}</div>`;
  setTimeout(() => {
    messageArea.innerHTML = "";
  }, 5000);
}

// Logout
function logout() {
  localStorage.clear();
  window.location.href = "/login.html";
}
