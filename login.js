import { auth } from "./firebase.js";
import { signInWithCustomToken } from "firebase/auth";

const form = document.getElementById("loginForm");
const message = document.getElementById("message");
const loginBtn = document.getElementById("loginBtn");

form.addEventListener("submit", async (event) => {
  event.preventDefault();

  message.textContent = "";
  message.className = "";
  loginBtn.disabled = true;

  try {
    const formData = new FormData(form);

    const phone = formData.get("phone").trim();
    const password = formData.get("password");

    const response = await fetch("/api/login", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ phone, password })
    });

    const result = await response.json();

    if (!response.ok || !result.success) {
      throw new Error(result.message || "ورود ناموفق بود.");
      window.location.href = "users.html";
    }

    await signInWithCustomToken(auth, result.token);

    message.textContent = "ورود موفقیت‌آمیز بود.";
    message.className = "success";

    window.location.href = "users.html";

  } catch (error) {
    message.textContent = error.message || "خطا در ورود.";
    message.className = "error";
  } finally {
    loginBtn.disabled = false;
  }
});
