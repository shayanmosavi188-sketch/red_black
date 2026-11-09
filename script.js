
import { auth } from "./firebase.js";
import { signInWithCustomToken } from "firebase/auth";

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
