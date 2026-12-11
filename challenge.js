import { getCurrentUser, apiFetch } from "./auth-client.js";
import { startNotifications } from "./notify.js";

// عناصر صفحه
const myAvatar = document.getElementById("myAvatar");
const myName = document.getElementById("myName");

const opponentAvatar = document.getElementById("opponentAvatar");
const opponentName = document.getElementById("opponentName");

const invitationMessage = document.getElementById("invitationMessage");
const challengeMessage = document.getElementById("challengeMessage");

const startButton = document.getElementById("startChallengeButton");
const cancelButton = document.getElementById("cancelChallengeButton");

// اطلاعات بازیکنان
let opponent = null;
let currentUser = null;
let needsOpponent = false;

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
      throw new Error("هیچ بازیکنی برای چالش انتخاب نشده!");
    }

    opponent = JSON.parse(savedOpponent);

    // پشتیبانی از هر دو نام id و uid
    opponent.uid = opponent.uid || opponent.id;

    if (!opponent.uid) {
      throw new Error("شناسه بازیکن معتبر نیست.");
    }

    opponentName.textContent =
      `${opponent.firstName || ""} ${opponent.lastName || ""}`.trim()
      || "بازیکن دوم";

    opponentAvatar.textContent =
      opponent.firstName?.charAt(0) || "?";

    invitationMessage.textContent =
      `قراره یک چالش ۱۶ سؤالی با ${opponent.firstName || "این بازیکن"} داشته باشی!`;

    return true;

  } catch (error) {
    // هنوز حریفی انتخاب نشده (مثلاً از صفحه‌ی اصلی اومده)
    needsOpponent = true;

    showMessage("");

    invitationMessage.textContent =
      "اول باید یه نفر رو از بین هم‌تایپ‌هات انتخاب کنی تا بتونی بهش چالش بدی.";

    startButton.textContent = "انتخاب حریف از هم‌تایپ‌ها 💘";
    startButton.disabled = false;

    return false;
  }
}

// نمایش اطلاعات کاربر فعلی
function loadCurrentUser(user) {
  currentUser = user;

  myName.textContent =
    user.firstName || "تو";

  myAvatar.textContent =
    user.firstName?.charAt(0) || "R";
}

// ارسال دعوت واقعی به سرور
async function sendChallengeInvitation() {
  if (needsOpponent) {
    window.location.href = "./type-users.html";
    return;
  }

  if (!currentUser || !opponent) {
    showMessage("اطلاعات بازیکنان کامل نیست!");
    return;
  }

  if (currentUser.uid === opponent.uid) {
    showMessage("نمی‌تونی خودت رو به چالش دعوت کنی!");
    return;
  }

  try {
    startButton.disabled = true;
    startButton.textContent = "در حال ارسال دعوت...";

    showMessage("داریم دعوت رو ارسال می‌کنیم... 😈", "success");

    // ارسال درخواست به API (احراز هویت با کوکی نشست)
    const response = await apiFetch("/api/challenge/create", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        opponentUid: opponent.uid
      })
    });

    let result = null;

    try {
      result = await response.json();
    } catch (parseError) {
      // سرور جواب JSON نداده
    }

    if (!response.ok || !result?.success) {
      throw new Error(
        result?.message || "ارسال دعوت با مشکل مواجه شد."
      );
    }

    // ذخیره شناسه چالش
    sessionStorage.setItem(
      "challengeSetup",
      JSON.stringify({
        challengeId: result.challengeId,
        player1: currentUser.uid,
        player2: opponent.uid,
        opponentName: opponent.firstName || "بازیکن دوم",
        status: "pending",
        createdAt: Date.now()
      })
    );

    invitationMessage.textContent =
      `دعوت برای ${opponent.firstName || "بازیکن دوم"} ارسال شد! حالا باید پاسخ بده.`;

    startButton.textContent = "دعوت ارسال شد ✓";

    showMessage(
      "دعوت ارسال شد! به‌محض اینکه جواب بده، همین‌جا بالای صفحه بهت خبر می‌دیم. 🔥",
      "success"
    );

  } catch (error) {
    console.error("Challenge invitation error:", error);

    showMessage(
      error.message || "ارسال دعوت ناموفق بود."
    );

    startButton.disabled = false;
    startButton.textContent = "ارسال دعوت دوباره 🎮";
  }
}

// دکمه ارسال دعوت
startButton.addEventListener(
  "click",
  sendChallengeInvitation
);

// بازگشت به صفحه کاربران
cancelButton.addEventListener("click", () => {
  window.location.href = "type-users.html";
});

// بررسی ورود کاربر (با کوکی نشست، بدون فایربیس سمت مرورگر)
async function initializePage() {
  let user = null;

  try {
    user = await getCurrentUser();
  } catch (error) {
    // مشکل شبکه یا سرور؛ کاربر رو به‌اشتباه به صفحه‌ی ورود نمی‌فرستیم
    showMessage(error.message || "خطا در اتصال به سرور.");
    startButton.disabled = true;
    return;
  }

  if (!user) {
    window.location.href = "login.html";
    return;
  }

  loadCurrentUser(user);
  loadOpponent();
  startNotifications();
}

initializePage();
