
import { auth } from "./firebase.js";
import { signInWithCustomToken } from "firebase/auth";

// کلید اطلاعات آزمون ذخیره‌شده
const PREFERENCES_DRAFT_KEY = "redBlackPreferencesDraft";

// خواندن اطلاعات آزمون
function getPreferencesDraft() {
  try {
    const saved = localStorage.getItem(PREFERENCES_DRAFT_KEY);
    return saved ? JSON.parse(saved) : null;
  } catch {
    return null;
  }
}

const preferencesDraft = getPreferencesDraft();

// عناصر فرم
const form = document.getElementById("registrationForm");
const message = document.getElementById("message");
const submitBtn = document.getElementById("submitBtn");

// مراحل
const stepOne = document.getElementById("stepOne");
const stepTwo = document.getElementById("stepTwo");

const nextStepBtn = document.getElementById("nextStepBtn");
const backStepBtn = document.getElementById("backStepBtn");

const currentStep = document.getElementById("currentStep");
const progressBar = document.getElementById("progressBar");

// سن
const ageInput = document.getElementById("age");
const decreaseAge = document.getElementById("decreaseAge");
const increaseAge = document.getElementById("increaseAge");

// انتخاب خودکار جنسیت بر اساس آزمون
if (
  preferencesDraft &&
  ["male", "female"].includes(preferencesDraft.gender)
) {
  const genderInput = form.querySelector(
    `input[name="gender"][value="${preferencesDraft.gender}"]`
  );

  if (genderInput) {
    genderInput.checked = true;
  }
}

// نمایش مرحله دوم
function showStepTwo() {
  if (!form.reportValidity()) return;

  stepOne.classList.add("hidden");
  stepTwo.classList.remove("hidden");

  currentStep.textContent = "۲";
  progressBar.style.width = "100%";

  message.textContent = "";
  message.className = "";
}

// بازگشت به مرحله اول
function showStepOne() {
  stepTwo.classList.add("hidden");
  stepOne.classList.remove("hidden");

  currentStep.textContent = "۱";
  progressBar.style.width = "50%";

  message.textContent = "";
  message.className = "";
}

// دکمه ادامه
nextStepBtn.addEventListener("click", showStepTwo);

// دکمه بازگشت
backStepBtn.addEventListener("click", showStepOne);

// افزایش سن
increaseAge.addEventListener("click", () => {
  ageInput.value = Number(ageInput.value || 0) + 1;
});

// کاهش سن
decreaseAge.addEventListener("click", () => {
  const age = Number(ageInput.value || 0);

  if (age > 1) {
    ageInput.value = age - 1;
  }
});

// ثبت‌نام
form.addEventListener("submit", async (event) => {
  event.preventDefault();

  message.textContent = "";
  message.className = "";

  if (!form.reportValidity()) return;

  submitBtn.disabled = true;

  let accountCreated = false;

  try {
    const formData = new FormData(form);

    const data = {
      firstName: formData.get("firstName").trim(),
      userId: formData.get("userId").trim(),
      gender: formData.get("gender"),
      age: Number(formData.get("age")),
      phone: formData.get("phone").trim(),
      password: formData.get("password")
    };

    if (!["male", "female"].includes(data.gender)) {
      throw new Error("لطفاً جنسیت خود را انتخاب کنید.");
    }

    // بررسی هماهنگی جنسیت آزمون و ثبت‌نام
    if (
      preferencesDraft &&
      preferencesDraft.gender !== data.gender
    ) {
      throw new Error(
        "جنسیت انتخاب‌شده در آزمون با فرم ثبت‌نام مطابقت ندارد."
      );
    }

    // ارسال اطلاعات ثبت‌نام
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

    // ورود به حساب ساخته‌شده
    await signInWithCustomToken(auth, result.token);

    accountCreated = true;

    // ذخیره پاسخ‌های آزمون در Firestore
    if (preferencesDraft) {
      const idToken = await auth.currentUser.getIdToken();

      const preferencesResponse = await fetch("/api/preferences", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${idToken}`
        },
        body: JSON.stringify({
          myType: preferencesDraft.myType,
          myRedFlags: preferencesDraft.myRedFlags,
          preferenceDetails: preferencesDraft.preferenceDetails
        })
      });

      const preferencesResult = await preferencesResponse.json();

      if (!preferencesResponse.ok || !preferencesResult.success) {
        throw new Error(
          preferencesResult.message ||
          "حساب ساخته شد، اما ذخیره پاسخ‌های آزمون ناموفق بود."
        );
      }

      // پاک کردن اطلاعات موقت فقط پس از ذخیره موفق
      localStorage.removeItem(PREFERENCES_DRAFT_KEY);
    }

    message.textContent = "ثبت‌نام با موفقیت انجام شد.";
    message.className = "success";

    // رفتن به آزمون پروفایل شخصی
    const returnPage = sessionStorage.getItem(
  "redBlackRegistrationReturn"
);

if (returnPage === "invite.html") {
  sessionStorage.removeItem("redBlackRegistrationReturn");
  window.location.href = "./invite.html";
} else {
  sessionStorage.removeItem("redBlackRegistrationReturn");
  window.location.href = "./type-users.html";
}

  } catch (error) {
    message.textContent = error.message || "خطا در ثبت‌نام. دوباره تلاش کنید.";
    message.className = "error";

    if (accountCreated) {
      submitBtn.disabled = true;
    } else {
      submitBtn.disabled = false;
    }

  } finally {
    if (!accountCreated) {
      submitBtn.disabled = false;
    }
  }
});

