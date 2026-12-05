import { getCurrentUser, logout, apiFetch } from "./auth-client.js";
import { startNotifications } from "./notify.js";

const userList = document.getElementById("userList");
const loadingMessage = document.getElementById("loadingMessage");
const message = document.getElementById("message");
const logoutBtn = document.getElementById("logoutBtn");
const preferencesBtn = document.getElementById("preferencesBtn");

preferencesBtn.addEventListener("click", () => {
  window.location.href = "preferences.html";
});

function renderUsers(users) {
  userList.replaceChildren();

  users.forEach((user) => {
    const item = document.createElement("div");
    item.className = "user-item";

    // نام یا لقب کاربر
    const name = document.createElement("span");
    name.className = "user-name";
    name.textContent = user.firstName || "کاربر";

    // شناسه اختصاصی
    const userId = document.createElement("span");
    userId.className = "user-id";
    userId.textContent = user.userId ? `@${user.userId}` : "";

    // سن
    const age = document.createElement("span");
    age.className = "user-age";
    age.textContent = user.age ? `${user.age} سال` : "";

    // اطلاعات پروفایل
    const profileTitle = document.createElement("h4");
    profileTitle.textContent = "پروفایل شخصیتی";

    const profileContent = document.createElement("p");

    const profileParts = [
      ...(user.myProfile?.personality || []),
      ...(user.myProfile?.style || []),
      ...(user.myProfile?.interests || [])
    ];

    profileContent.textContent = profileParts.length
      ? profileParts.join("، ")
      : "هنوز پروفایلش رو تکمیل نکرده.";

    // جزئیات پاسخ‌ها
    const detailsTitle = document.createElement("h4");
    detailsTitle.textContent = "ویژگی‌های انتخاب‌شده";

    const detailsContent = document.createElement("p");

    detailsContent.textContent = user.profileDetails?.length
      ? user.profileDetails.map((detail) => detail.label).join("، ")
      : "اطلاعاتی ثبت نشده.";

    const profileInfo = document.createElement("div");
    profileInfo.className = "user-preferences";

    profileInfo.append(
      profileTitle,
      profileContent,
      detailsTitle,
      detailsContent
    );

    item.append(name, userId, age, profileInfo);

    item.addEventListener("click", () => {
      sessionStorage.setItem("selectedUser", JSON.stringify(user));
      window.location.href = "chat.html";
    });

    userList.appendChild(item);
  });
}

async function loadUsers() {
  let currentUser = null;

  try {
    currentUser = await getCurrentUser();
  } catch (error) {
    // مشکل شبکه یا سرور؛ کاربر رو به‌اشتباه به صفحه‌ی ورود نمی‌فرستیم
    loadingMessage.textContent = "";
    message.textContent = error.message || "خطا در اتصال به سرور.";
    message.className = "error";
    return;
  }

  if (!currentUser) {
    window.location.href = "login.html";
    return;
  }

  startNotifications();

  try {
    loadingMessage.textContent = "در حال دریافت کاربران...";

    const response = await apiFetch("/api/users");

    let result = null;

    try {
      result = await response.json();
    } catch (parseError) {
      // سرور جواب JSON نداده
    }

    if (!response.ok || !result?.success) {
      throw new Error(result?.message || "دریافت کاربران ناموفق بود.");
    }

    if (result.users.length === 0) {
      loadingMessage.textContent = "هنوز کاربر دیگری ثبت‌نام نکرده است.";
      userList.replaceChildren();
      return;
    }

    loadingMessage.textContent = "";

    renderUsers(result.users);
  } catch (error) {
    loadingMessage.textContent = "";
    message.textContent = error.message || "خطا در دریافت کاربران.";
    message.className = "error";
  }
}

logoutBtn.addEventListener("click", async () => {
  try {
    await logout();
    sessionStorage.removeItem("selectedUser");
    window.location.href = "login.html";
  } catch (error) {
    message.textContent = "خروج از حساب انجام نشد.";
    message.className = "error";
  }
});

loadUsers();
