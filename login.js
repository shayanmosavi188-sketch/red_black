import { auth } from "./firebase.js";
import { signInWithCustomToken } from "firebase/auth";

const form = document.getElementById("loginForm");
const message = document.getElementById("message");
const loginBtn = document.getElementById("loginBtn");

// صفحه‌هایی که بعد از ورود اجازه داریم کاربر رو به‌طور خودکار بهشون برگردونیم
const RETURN_KEY = "redBlackRegistrationReturn";

const ALLOWED_RETURN_PAGES = [
  "preferences.html",
  "invite.html",
  "profile.html",
  "type-users.html",
  "users.html"
];

function getRedirectTarget() {
  try {
    const target = sessionStorage.getItem(RETURN_KEY);

    sessionStorage.removeItem(RETURN_KEY);

    if (ALLOWED_RETURN_PAGES.includes(target)) {
      return `./${target}`;
    }
  } catch (error) {
    console.warn(error);
  }

  return "./users.html";
}

// ارقام فارسی و عربی به انگلیسی، و حذف فاصله و خط تیره
function normalizePhone(value) {
  return String(value || "")
    .replace(/[۰-۹]/g, digit => "۰۱۲۳۴۵۶۷۸۹".indexOf(digit))
    .replace(/[٠-٩]/g, digit => "٠١٢٣٤٥٦٧٨٩".indexOf(digit))
    .replace(/\D/g, "");
}

// موقت: ورود فایربیس فقط تلاشیه و بیشتر از ۳ ثانیه صبر نمی‌کنه.
// ورود اصلی با کوکی نشست انجام شده؛ وقتی همه‌ی صفحه‌ها از فایربیس
// سمت مرورگر جدا شدن، این تابع و ایمپورت‌های بالاش حذف می‌شن.
async function tryFirebaseSignIn(token) {
  if (!token) return;

  try {
    await Promise.race([
      signInWithCustomToken(auth, token),
      new Promise((_, reject) =>
        setTimeout(() => reject(new Error("timeout")), 3000)
      )
    ]);
  } catch (error) {
    console.warn("Firebase sign-in skipped:", error.message);
  }
}

function showMessage(text, type) {
  message.textContent = text;
  message.className = type || "";
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();

  showMessage("", "");
  loginBtn.disabled = true;

  let redirecting = false;

  try {
    const formData = new FormData(form);

    const phone = normalizePhone(formData.get("phone"));
    const password = String(formData.get("password") || "");

    if (!/^09\d{9}$/.test(phone)) {
      throw new Error("شماره موبایل معتبر نیست. مثل 09123456789 وارد کن.");
    }

    if (!password) {
      throw new Error("رمز عبور رو وارد کن.");
    }

    const response = await fetch("/api/login", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ phone, password })
    });

    let result = null;

    try {
      result = await response.json();
    } catch (parseError) {
      // سرور جواب JSON نداده (مثلاً صفحه خطا)
    }

    if (!response.ok || !result?.success) {
      throw new Error(result?.message || "ورود ناموفق بود.");
    }

    // موقت: تا وقتی همه‌ی صفحه‌ها بدون فایربیس نشدن
    await tryFirebaseSignIn(result.token);

    showMessage("ورود موفقیت‌آمیز بود.", "success");

    redirecting = true;

    window.location.href = getRedirectTarget();
  } catch (error) {
    console.error("Login error:", error);

    let text = error.message || "خطا در ورود.";

    if (error instanceof TypeError) {
      // fetch وقتی اینترنت یا سرور در دسترس نباشه TypeError می‌ده
      text = "اتصال برقرار نشد. اینترنتت رو بررسی کن و دوباره تلاش کن.";
    } else if (typeof error.code === "string" && error.code.startsWith("auth/")) {
      // خطای Firebase (پیام‌هاش انگلیسیه)
      text = "ورود انجام نشد. دوباره تلاش کن.";
    }

    showMessage(text, "error");
  } finally {
    if (!redirecting) {
      loginBtn.disabled = false;
    }
  }
});
