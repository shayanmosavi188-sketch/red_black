import { auth } from "./firebase.js";
import { onAuthStateChanged } from "firebase/auth";

// عناصر صفحه
const myAvatar = document.getElementById("myAvatar");
const myName = document.getElementById("myName");

const opponentAvatar = document.getElementById("opponentAvatar");
const opponentName = document.getElementById("opponentName");

const invitationMessage = document.getElementById("invitationMessage");
const challengeMessage = document.getElementById("challengeMessage");

const startButton = document.getElementById("startChallengeButton");
const cancelButton = document.getElementById("cancelChallengeButton");

// اطلاعات حریف انتخاب‌شده
let opponent = null;
let currentUser = null;

// نمایش پیام
function showMessage(text, type = "error") {
  challengeMessage.textContent = text;
  challengeMessage.style.color =
    type === "success" ? "#48d597" : "#ff5555";
}

// خواندن اطلاعات حریف
function loadOpponent() {
  try {
    const savedOpponent =
      sessionStorage.getItem("challengeOpponent");

    if (!savedOpponent) {
      throw new Error("هیچ حریفی برای چالش انتخاب نشده!");
    }

    opponent = JSON.parse(savedOpponent);

    if (!opponent.uid) {
      throw new Error("اطلاعات حریف معتبر نیست.");
    }

    opponentName.textContent =
      `${opponent.firstName} ${opponent.lastName}`.trim() || "بازیکن دوم";

    opponentAvatar.textContent =
      opponent.firstName?.charAt(0) || "?";

    invitationMessage.textContent =
      `قراره یک چالش ۱۶ سؤالی با ${opponent.firstName || "این کاربر"} داشته باشی!`;

    return true;

  } catch (error) {
    showMessage(error.message);
    startButton.disabled = true;
    return false;
  }
}

// نمایش اطلاعات بازیکن اول
function loadCurrentUser(user) {
  currentUser = user;

  myName.textContent =
    user.displayName || "تو";

  myAvatar.textContent =
    user.displayName?.charAt(0) || "R";
}

// آماده‌سازی اولیه بازی
function prepareChallenge() {
  if (!currentUser || !opponent) {
    showMessage("اطلاعات بازیکنان کامل نیست!");
    return;
  }

  if (currentUser.uid === opponent.uid) {
    showMessage("نمی‌تونی خودت رو به چالش دعوت کنی!");
    return;
  }

  const challengeSetup = {
    player1: currentUser.uid,
    player2: opponent.uid,
    opponentName: opponent.firstName || "بازیکن دوم",
    status: "prepared",
    createdAt: Date.now()
  };

  sessionStorage.setItem(
    "challengeSetup",
    JSON.stringify(challengeSetup)
  );

  invitationMessage.textContent =
    "اطلاعات بازی آماده شد! حالا می‌تونیم وارد مرحله ساخت اتاق بازی بشیم. 🔥";

  startButton.textContent = "آماده شد ✓";
  startButton.disabled = true;

  showMessage(
    "آماده‌سازی با موفقیت انجام شد!",
    "success"
  );
}

// دکمه آماده‌سازی
startButton.addEventListener(
  "click",
  prepareChallenge
);

// بازگشت به کاربران
cancelButton.addEventListener("click", () => {
  window.location.href = "type-users.html";
});

// بررسی ورود کاربر
onAuthStateChanged(auth, user => {
  if (!user) {
    window.location.href = "login.html";
    return;
  }

  loadCurrentUser(user);
  loadOpponent();
});


