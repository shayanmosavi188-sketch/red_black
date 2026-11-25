import { auth } from "./firebase.js";
import { signInWithCustomToken } from "firebase/auth";

// ==============================
// تنظیمات
// ==============================

const MIN_AGE = 18;
const MAX_AGE = 120;

// کلیدهایی که با preferences.js و login.js مشترکن
const QUIZ_PROGRESS_KEY = "redBlackQuizProgress";
const RETURN_KEY = "redBlackRegistrationReturn";

const ALLOWED_RETURN_PAGES = [
  "preferences.html",
  "invite.html",
  "profile.html",
  "type-users.html",
  "users.html"
];

// ==============================
// عناصر صفحه
// ==============================

const form = document.getElementById("registrationForm");
const message = document.getElementById("message");
const submitBtn = document.getElementById("submitBtn");

const stepOne = document.getElementById("stepOne");
const stepTwo = document.getElementById("stepTwo");

const nextStepBtn = document.getElementById("nextStepBtn");
const backStepBtn = document.getElementById("backStepBtn");

const currentStep = document.getElementById("currentStep");
const progressBar = document.getElementById("progressBar");

const ageInput = document.getElementById("age");
const decreaseAge = document.getElementById("decreaseAge");
const increaseAge = document.getElementById("increaseAge");

// اعتبارسنجی رو خودمون انجام می‌دیم (فیلدهای مرحله دوم وقتی مخفین،
// جلوی اعتبارسنجی خود مرورگر رو می‌گیرن)
form.noValidate = true;

// ==============================
// توابع کمکی
// ==============================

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

// ارقام فارسی و عربی به انگلیسی و حذف هر چیزی جز رقم
function normalizePhone(value) {
  return String(value || "")
    .replace(/[۰-۹]/g, digit => "۰۱۲۳۴۵۶۷۸۹".indexOf(digit))
    .replace(/[٠-٩]/g, digit => "٠١٢٣٤٥٦٧٨٩".indexOf(digit))
    .replace(/\D/g, "");
}

function normalizeNumber(value) {
  return Number(
    String(value || "")
      .replace(/[۰-۹]/g, digit => "۰۱۲۳۴۵۶۷۸۹".indexOf(digit))
      .replace(/[٠-٩]/g, digit => "٠١٢٣٤٥٦٧٨٩".indexOf(digit))
  );
}

function normalizeUserId(value) {
  return String(value || "")
    .trim()
    .replace(/^@/, "")
    .toLowerCase();
}

// فقط فیلدهای همون مرحله رو چک می‌کنه
function validateStep(section) {
  for (const input of section.querySelectorAll("input")) {
    if (!input.checkValidity()) {
      input.reportValidity();
      return false;
    }
  }

  return true;
}

// جنسیتی که کاربر توی آزمون انتخاب کرده بود
function getQuizGender() {
  try {
    const saved = JSON.parse(localStorage.getItem(QUIZ_PROGRESS_KEY));

    return ["male", "female"].includes(saved?.gender) ? saved.gender : null;
  } catch (error) {
    return null;
  }
}

// بعد از ثبت‌نام کجا بره؟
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

  // حساب تازه هنوز آزمون نداده، پس اول می‌ره سراغ آزمون
  return "./preferences.html";
}

// ==============================
// انتخاب خودکار جنسیت بر اساس آزمون
// ==============================

const quizGender = getQuizGender();

if (quizGender) {
  const genderInput = form.querySelector(
    `input[name="gender"][value="${quizGender}"]`
  );

  if (genderInput) {
    genderInput.checked = true;
  }
}

// ==============================
// مراحل
// ==============================

function showStepTwo() {
  if (!validateStep(stepOne)) return;

  const age = normalizeNumber(ageInput.value);

  if (!Number.isInteger(age) || age < MIN_AGE || age > MAX_AGE) {
    showMessage(`این اپ فقط برای ${MIN_AGE} سال به بالاست.`, "error");
    return;
  }

  const userId = normalizeUserId(document.getElementById("userId").value);

  if (!/^[a-z0-9_]{3,30}$/.test(userId)) {
    showMessage(
      "شناسه باید ۳ تا ۳۰ کاراکتر باشه و فقط حروف انگلیسی، عدد و _ داشته باشه.",
      "error"
    );
    return;
  }

  stepOne.classList.add("hidden");
  stepTwo.classList.remove("hidden");

  currentStep.textContent = "۲";
  progressBar.style.width = "100%";

  showMessage("", "");
}

function showStepOne() {
  stepTwo.classList.add("hidden");
  stepOne.classList.remove("hidden");

  currentStep.textContent = "۱";
  progressBar.style.width = "50%";

  showMessage("", "");
}

nextStepBtn.addEventListener("click", showStepTwo);
backStepBtn.addEventListener("click", showStepOne);

// ==============================
// سن
// ==============================

increaseAge.addEventListener("click", () => {
  const age = normalizeNumber(ageInput.value) || MIN_AGE;

  ageInput.value = Math.min(MAX_AGE, age + 1);
});

decreaseAge.addEventListener("click", () => {
  const age = normalizeNumber(ageInput.value) || MIN_AGE;

  ageInput.value = Math.max(MIN_AGE, age - 1);
});

// ==============================
// ثبت‌نام
// ==============================

form.addEventListener("submit", async (event) => {
  event.preventDefault();

  // Enter توی مرحله اول فقط باید بره مرحله بعد
  if (!stepOne.classList.contains("hidden")) {
    showStepTwo();
    return;
  }

  showMessage("", "");

  if (!validateStep(stepOne) || !validateStep(stepTwo)) return;

  submitBtn.disabled = true;

  let redirecting = false;

  try {
    const formData = new FormData(form);

    const data = {
      firstName: String(formData.get("firstName") || "").trim(),
      userId: normalizeUserId(formData.get("userId")),
      gender: formData.get("gender"),
      age: normalizeNumber(formData.get("age")),
      phone: normalizePhone(formData.get("phone")),
      password: String(formData.get("password") || "")
    };

    if (!["male", "female"].includes(data.gender)) {
      throw new Error("لطفاً جنسیت خود را انتخاب کنید.");
    }

    if (!Number.isInteger(data.age) || data.age < MIN_AGE || data.age > MAX_AGE) {
      throw new Error(`این اپ فقط برای ${MIN_AGE} سال به بالاست.`);
    }

    if (!/^09\d{9}$/.test(data.phone)) {
      throw new Error("شماره موبایل معتبر نیست. مثل 09123456789 وارد کن.");
    }

    if (data.password.length < 8) {
      throw new Error("رمز عبور باید حداقل ۸ کاراکتر باشه.");
    }

    // جنسیت باید با آزمون هماهنگ باشه تا جواب‌هاش حفظ بشه
    if (quizGender && quizGender !== data.gender) {
      throw new Error(
        "جنسیتی که توی آزمون انتخاب کردی با اینجا فرق داره. همون رو انتخاب کن تا جواب‌هات از بین نره."
      );
    }

    const response = await fetch("/api/register", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(data)
    });

    let result = null;

    try {
      result = await response.json();
    } catch (parseError) {
      // سرور جواب JSON نداده
    }

    if (!response.ok || !result?.success) {
      throw new Error(result?.message || "ثبت‌نام ناموفق بود.");
    }

    // از اینجا به بعد حساب ساخته شده و کوکی نشست هم گذاشته شده
    redirecting = true;

    // موقت: تا وقتی همه‌ی صفحه‌ها بدون فایربیس نشدن
    await tryFirebaseSignIn(result.token);

    showMessage("ثبت‌نام با موفقیت انجام شد.", "success");

    window.location.href = getRedirectTarget();
  } catch (error) {
    console.error("Register error:", error);

    let text = error.message || "خطا در ثبت‌نام. دوباره تلاش کنید.";

    if (error instanceof TypeError) {
      text = "اتصال برقرار نشد. اینترنتت رو بررسی کن و دوباره تلاش کن.";
    }

    showMessage(text, "error");
  } finally {
    if (!redirecting) {
      submitBtn.disabled = false;
    }
  }
});
