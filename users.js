
const userList = document.getElementById("userList");
const message = document.getElementById("message");
const logoutBtn = document.getElementById("logoutBtn");

const token = localStorage.getItem("userToken");
const currentUser = JSON.parse(
  localStorage.getItem("userInfo") || "null"
);

if (!token || !currentUser) {
  window.location.replace("login.html");
}

async function loadUsers() {
  try {
    const response = await fetch("/api/users", {
      method: "GET",
      headers: {
        "x-user-token": token
      }
    });

    const result = await response.json();

    if (!response.ok || !result.success) {
      throw new Error(result.message || "دریافت کاربران ناموفق بود.");
    }

    userList.innerHTML = "";

    if (!result.users || result.users.length === 0) {
      userList.textContent = "هنوز کاربر دیگری ثبت‌نام نکرده است.";
      return;
    }

    result.users.forEach((user) => {
      const item = document.createElement("div");
      item.className = "user-item";

      const name = document.createElement("strong");
      name.textContent = `${user.first_name} ${user.last_name}`;

      item.appendChild(name);

      item.addEventListener("click", () => {
        sessionStorage.setItem("selectedUser", JSON.stringify({
          id: user.id,
          name: `${user.first_name} ${user.last_name}`
        }));

        window.location.href = "chat.html";
      });

      userList.appendChild(item);
    });

  } catch (error) {
    message.textContent = error.message;
    message.className = "error";
  }
}

logoutBtn.addEventListener("click", () => {
  localStorage.removeItem("userToken");
  localStorage.removeItem("userInfo");
  sessionStorage.removeItem("selectedUser");

  window.location.replace("login.html");
});

if (token && currentUser) {
  loadUsers();
}
