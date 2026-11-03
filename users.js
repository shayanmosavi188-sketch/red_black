
import { auth } from "./firebase.js";
import {
  onAuthStateChanged,
  signOut
} from "firebase/auth";

const userList = document.getElementById("userList");
const loadingMessage = document.getElementById("loadingMessage");
const message = document.getElementById("message");
const logoutBtn = document.getElementById("logoutBtn");
const preferencesBtn = document.getElementById("preferencesBtn");

preferencesBtn.addEventListener("click", () => {
  window.location.href = "preferences.html";
});

onAuthStateChanged(auth, async (currentUser) => {
  if (!currentUser) {
    window.location.href = "login.html";
    return;
  }

  try {
    loadingMessage.textContent = "در حال دریافت کاربران...";

    const token = await currentUser.getIdToken();

    const response = await fetch("/api/users", {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`
      }
    });

    const result = await response.json();

    if (!response.ok || !result.success) {
      throw new Error(result.message || "دریافت کاربران ناموفق بود.");
    }

    userList.replaceChildren();

    if (result.users.length === 0) {
      loadingMessage.textContent = "هنوز کاربر دیگری ثبت‌نام نکرده است.";
      return;
    }

    loadingMessage.textContent = "";

    result.users.forEach((user) => {
      const item = document.createElement("div");
      item.className = "user-item";

      const name = document.createElement("span");
      name.textContent = `${user.firstName} ${user.lastName}`;

      const age = document.createElement("span");
      age.textContent = user.age ? `${user.age} سال` : "";

      const typeTitle = document.createElement("h4");
      typeTitle.textContent = "❤️ سلیقه من";

      const typeContent = document.createElement("p");
      typeContent.textContent =
        user.myType?.length
          ? user.myType.join("، ")
          : "هنوز سلیقه‌اش رو ثبت نکرده.";

      const redFlagsTitle = document.createElement("h4");
      redFlagsTitle.textContent = "🚩 خط قرمزهای من";

      const redFlagsContent = document.createElement("p");
      redFlagsContent.textContent =
        user.myRedFlags?.length
          ? user.myRedFlags.join("، ")
          : "هنوز خط قرمزی ثبت نکرده.";

      const profileInfo = document.createElement("div");
      profileInfo.className = "user-preferences";

      profileInfo.append(
        typeTitle,
        typeContent,
        redFlagsTitle,
        redFlagsContent
      );

      item.append(name, age, profileInfo);

      item.addEventListener("click", () => {
        sessionStorage.setItem("selectedUser", JSON.stringify(user));
        window.location.href = "chat.html";
      });

      userList.appendChild(item);
    });

  } catch (error) {
    loadingMessage.textContent = "";
    message.textContent = error.message || "خطا در دریافت کاربران.";
    message.className = "error";
  }
});

logoutBtn.addEventListener("click", async () => {
  try {
    await signOut(auth);
    sessionStorage.removeItem("selectedUser");
    window.location.href = "login.html";
  } catch (error) {
    message.textContent = "خروج از حساب انجام نشد.";
    message.className = "error";
  }
});
