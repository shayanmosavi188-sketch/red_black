questionText.textContent = "مسیر تو در این چالش به پایان رسید.";
  questionCounter.textContent = "پایان مسیر";

  progressBar.style.width = "100%";

  waitingSection.querySelector("h3").textContent =
    "جواب‌هات ثبت شدن 🔒";

  waitingSection.querySelector("p").textContent =
    "منتظریم نفر دوم هم مسیر خودش رو تموم کنه. لازم نیست هم‌زمان آنلاین باشید.";

  showMessage(
    roomMessage,
    "پیشرفت تو ذخیره شده و می‌تونی بعداً برگردی.",
    "#4caf83"
  );

  updateResultAvailability();
}

// بررسی آماده‌شدن نتیجه
function updateResultAvailability() {
  if (!resultButton) return;

  if (resultAvailable) {
    resultButton.hidden = false;

    waitingSection.querySelector("h3").textContent =
      "نتیجه چالش آماده شد! 🎉";

    waitingSection.querySelector("p").textContent =
      "هر دو نفر مسیر خودشون رو تموم کردن. حالا می‌تونید نتیجه رو ببینید.";

    showMessage(
      roomMessage,
      "نتیجه نهایی آماده است.",
      "#4caf83"
    );
  } else {
    resultButton.hidden = true;
  }
}

// بررسی وضعیت هر دو نفر
async function checkChallengeState() {
  try {
    const data = await apiRequest(
      /api/challenge/state?challengeId=${encodeURIComponent(challengeId)}
    );

    resultAvailable =
      data.resultAvailable === true ||
      data.bothFinished === true;

    const progress = data.myProgress || {};

    myFinished =
      progress.completed === true ||
      progress.stopped === true;

    if (myFinished) {
      showFinishedState();
    } else if (Number.isInteger(progress.nextQuestion)) {
      const nextStage =
        Math.floor(progress.nextQuestion / 5) + 1;

      const nextIndex =
        progress.nextQuestion % 5;

      if (
        nextStage !== stage ||
        nextIndex !== questionIndex
      ) {
        stage = nextStage;
        questionIndex = nextIndex;
        renderQuestion();
      }
    }

    updateResultAvailability();

    if (resultAvailable) {
      clearInterval(polling);
    }

  } catch (error) {
    console.error("Challenge state error:", error);
  }
}

// شروع بررسی دوره‌ای
function startPolling() {
  if (polling) clearInterval(polling);

  polling = setInterval(() => {
    // وقتی تب پنهانه درخواست نمی‌فرستیم
    if (document.visibilityState === "hidden") return;

    checkChallengeState();
  }, 5000);
}

// اتصال دکمه ثبت جواب
submitAnswerButton.addEventListener("click", submitAnswer);

// وقتی کاربر به تب برگرده، وضعیت فوراً به‌روز می‌شه
document.addEventListener("visibilitychange", () => {
  if (
    document.visibilityState === "visible" &&
    challengeId &&
    !resultAvailable
  ) {
    checkChallengeState();
  }
});

// شروع صفحه: بررسی ورود با کوکی نشست (بدون فایربیس سمت مرورگر)
async function startRoom() {
  try {
    currentUser = await getCurrentUser();
  } catch (error) {
    // مشکل شبکه یا سرور؛ کاربر رو به‌اشتباه به صفحه‌ی ورود نمی‌فرستیم
    loadingMessage.textContent =
      error.message || "خطا در اتصال به سرور.";
    return;
  }

  if (!currentUser) {
    window.location.href = "./login.html";
    return;
  }

  try {
    await initializeRoom();
  } catch (error) {
    loadingMessage.textContent = error.message;
  }
}

startRoom();

// پاک‌سازی هنگام خروج
window.addEventListener("beforeunload", () => {
  if (polling) clearInterval(polling);
  clearTimeout(popupTimeout);
});
