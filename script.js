
import { auth } from "./firebase.js";
import { signInWithCustomToken } from "firebase/auth";

const form = document.getElementById("registrationForm");
const message = document.getElementById("message");
const submitBtn = document.getElementById("submitBtn");

form.addEventListener("submit", async (event) => {
  event.preventDefault();

  message.textContent = "";
  message.className = "";

  submitBtn.disabled = true;

  try {
    const formData = new FormData(form);

    const data = {
      firstName: formData.get("firstName").trim(),
      lastName: formData.get("lastName").trim(),
      gender: formData.get("gender"),
      age: Number(formData.get("age")),
      phone: formData.get("phone").trim(),
      password: formData.get("password")
    };

    if (!["male", "female"].includes(data.gender)) {
      throw new Error("لطفاً جنسیت خود را انتخاب کنید.");
    }

    const response = await fetch("/api/register", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(data)
    });

    const result = await response.json();

    if (!response.ok || !result.success) {
      throw new Error(result.message || "ثبت‌نام ناموفق بود.");
    }

    await signInWithCustomToken(auth, result.token);

    message.textContent = "ثبت‌نام با موفقیت انجام شد.";
    message.className = "success";

    window.location.href = "preferences.html";

  } catch (error) {
    message.textContent =
      error.message || "خطا در ثبت‌نام. دوباره تلاش کنید.";

    message.className = "error";

  } finally {
    submitBtn.disabled = false;
  }
});
