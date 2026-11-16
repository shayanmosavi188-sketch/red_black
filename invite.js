import { auth, db } from "./firebase.js";
import {
  doc,
  getDoc,
  updateDoc,
  serverTimestamp
} from "firebase/firestore";
import { onAuthStateChanged } from "firebase/auth";
import { inviteQuestions } from "./point-invit.js";

// =====================================
// عناصر صفحه
// =====================================


const profilePercentage =document.getElementById("profilePercentage");

const profileProgressBar =document.getElementById("profileProgressBar");

const profileProgressText =document.getElementById("profileProgressText");
const myScore = document.getElementById("myScore");
const myCoins = document.getElementById("myCoins");
const questionCategory = document.getElementById("questionCategory");
const questionText = document.getElementById("questionText");
const questionNumber = document.getElementById("questionNumber");
const answersGrid = document.getElementById("answersGrid");
const gameMessage = document.getElementById("gameMessage");

const nextQuestion = document.getElementById("nextQuestion");
const peopleAnswers = document.getElementById("peopleAnswers");
const removeOptions = document.getElementById("removeOptions");
const secondChance = document.getElementById("secondChance");
const exitGame = document.getElementById("exitGame");

const registrationMessage = document.getElementById("registrationMessage");
const registrationButton = document.getElementById("registrationButton");

// =====================================
// وضعیت بازی
// =====================================

let currentQuestion = 0;
let score = 0;
let coins = 100;

let user = null;
let selectedAnswer = null;
let isSaving = false;
let gameFinished = false;

let answers = [];
let usedTools = [];

const STORAGE_KEY = "redBlackInviteProgress";

// =====================================
// ذخیره و بازیابی پیشرفت
// =====================================

function saveProgress() {
  const progress = {
    currentQuestion,
    score,
    coins,
    answers,
    usedTools
  };

  sessionStorage.setItem(
    STORAGE_KEY,
    JSON.stringify(progress)
  );
}

function loadProgress() {
  const saved = sessionStorage.getItem(STORAGE_KEY);

  if (!saved) return;

  try {
    const progress = JSON.parse(saved);

    currentQuestion = progress.currentQuestion ?? 0;
    score = progress.score ?? 0;
    coins = progress.coins ?? 100;
    answers = progress.answers ?? [];
    usedTools = progress.usedTools ?? [];

    if (currentQuestion >= inviteQuestions.length) {
      currentQuestion = 0;
      score = 0;
      coins = 100;
      answers = [];
      usedTools = [];
    }
  } catch (error) {
    console.error("خطا در بازیابی اطلاعات:", error);
  }
}

// =====================================
// درصد تکمیل پروفایل
// =====================================
function updateProfileProgress() {
  const total = inviteQuestions.length;

  const completed = new Set(
    answers.map(answer => answer.questionId)
  ).size;

  const percentage = Math.round(
    (completed / total) * 100
  );

  profilePercentage.textContent =
    `${percentage.toLocaleString("fa-IR")}٪`;

  profileProgressBar.style.width =
    `${percentage}%`;

  profileProgressText.textContent =
    `${completed.toLocaleString("fa-IR")} از ${total.toLocaleString("fa-IR")} سؤال پاسخ داده شده`;

  return percentage;
}


// =====================================
// به‌روزرسانی اطلاعات نمایشی
// =====================================

function updateHeader() {
  myScore.textContent = score.toLocaleString("fa-IR");
  myCoins.textContent = `${coins.toLocaleString("fa-IR")} 🪙`;

  updateProfileProgress();
}

// =====================================
// نمایش سؤال
// =====================================

function showQuestion() {
  if (currentQuestion >= inviteQuestions.length) {
    finishGame();
    return;
  }

  selectedAnswer = null;

  const question = inviteQuestions[currentQuestion];

  questionCategory.textContent = question.category;
  questionText.textContent = question.title;

  questionNumber.textContent =
    `سؤال ${ (currentQuestion + 1).toLocaleString("fa-IR") } از ${inviteQuestions.length.toLocaleString("fa-IR")}`;

  answersGrid.innerHTML = "";

  question.options.forEach((option, index) => {
    const button = document.createElement("button");

    button.className = "answer-option";
    button.dataset.index = index;
    button.dataset.optionId = option.id;
    button.textContent = option.text;

    button.addEventListener("click", () => {
      selectAnswer(index);
    });

    answersGrid.appendChild(button);
  });

  gameMessage.textContent = "";
  nextQuestion.hidden = true;

  updateHeader();
}

// =====================================
// انتخاب پاسخ
// =====================================

async function selectAnswer(index) {
  if (selectedAnswer !== null || isSaving || gameFinished) {
    return;
  }

  const question = inviteQuestions[currentQuestion];
  const option = question.options[index];

  if (!option) return;

  selectedAnswer = {
    questionId: question.id,
    category: question.category,
    optionId: option.id,
    optionText: option.text
  };

  const buttons = answersGrid.querySelectorAll(".answer-option");

  buttons.forEach(button => {
    button.disabled = true;

    if (button.dataset.optionId === option.id) {
      button.classList.add("selected");
    }
  });

  answers = answers.filter(
    answer => answer.questionId !== question.id
  );

  answers.push(selectedAnswer);

  score += 10;

  gameMessage.textContent = "پاسخت ثبت شد!";
  nextQuestion.hidden = false;

  updateHeader();
  saveProgress();

  await saveAnswers();
}

// =====================================
// ذخیره پاسخ‌ها در فایربیس
// =====================================

async function saveAnswers() {
  if (!user) return;

  try {
    isSaving = true;

    const userRef = doc(db, "users", user.uid);
    const userSnapshot = await getDoc(userRef);

    const profileData = {
      inviteAnswers: answers,
      inviteScore: score,
      inviteProfileProgress: updateProfileProgress(),
      inviteUpdatedAt: serverTimestamp()
    };

    if (userSnapshot.exists()) {
      await updateDoc(userRef, profileData);
    } else {
      console.warn("پروفایل کاربر در Firestore پیدا نشد.");
    }

  } catch (error) {
    console.error("خطا در ذخیره پاسخ‌ها:", error);
    gameMessage.textContent =
      "ذخیره آنلاین انجام نشد؛ پیشرفت فعلاً روی همین دستگاه باقی می‌ماند.";
  } finally {
    isSaving = false;
  }
}

// =====================================
// سؤال بعدی
// =====================================

nextQuestion.addEventListener("click", () => {
  if (selectedAnswer === null || isSaving) return;

  currentQuestion++;

  saveProgress();

  // بعد از پاسخ سؤال چهارم، درخواست ثبت‌نام
  if (currentQuestion === 4 && !user) {
    registrationMessage.hidden = false;
    nextQuestion.hidden = true;
    return;
  }

  if (currentQuestion >= inviteQuestions.length) {
    finishGame();
    return;
  }

  showQuestion();
});

// =====================================
// ابزار: جواب‌های مردم
// =====================================

peopleAnswers.addEventListener("click", () => {
  gameMessage.textContent =
    "آمار واقعی پاسخ کاربران هنوز در دسترس نیست.";
});

// =====================================
// ابزار: حذف دو گزینه
// =====================================

removeOptions.addEventListener("click", () => {
  gameMessage.textContent =
    "چون این سؤال‌ها سلیقه‌ای هستند، هیچ گزینه‌ای به‌عنوان پاسخ اشتباه حذف نمی‌شود.";
});

// =====================================
// ابزار: شانس مجدد
// =====================================

secondChance.addEventListener("click", () => {
  if (usedTools.includes("secondChance")) {
    gameMessage.textContent =
      "از شانس مجدد قبلاً استفاده کردی.";
    return;
  }

  if (selectedAnswer === null) {
    gameMessage.textContent =
      "اول باید یک گزینه انتخاب کنی.";
    return;
  }

  if (coins < 40) {
    gameMessage.textContent =
      "سکه کافی نداری!";
    return;
  }

  coins -= 40;
  score = Math.max(0, score - 10);

  answers = answers.filter(
    answer => answer.questionId !==
      inviteQuestions[currentQuestion].id
  );

  selectedAnswer = null;
  usedTools.push("secondChance");

  saveProgress();
  updateHeader();

  showQuestion();

  gameMessage.textContent =
    "حالا می‌تونی دوباره جواب بدی!";

  saveAnswers();
});

// =====================================
// پایان بازی
// =====================================

async function finishGame() {
  if (gameFinished) return;

  gameFinished = true;

  questionCategory.textContent = "پایان بازی";
  questionText.textContent = "پروفایل سلیقه‌ات تکمیل شد!";
  questionNumber.textContent =
    `${answers.length.toLocaleString("fa-IR")} پاسخ ثبت‌شده`;

  answersGrid.innerHTML = "";

  gameMessage.textContent =
    `امتیاز نهایی تو: ${score.toLocaleString("fa-IR")} | تکمیل پروفایل: ${updateProfileProgress()}%`;

  nextQuestion.hidden = true;

  await saveAnswers();
  saveProgress();
}

// =====================================
// انتقال به ثبت‌نام با حفظ مسیر بازگشت
// =====================================

function goToRegistration() {
  saveProgress();

  sessionStorage.setItem(
    "redBlackRegistrationReturn",
    "invite.html"
  );

  window.location.href = "./index.html";
}

// =====================================
// خروج از بازی
// =====================================

exitGame.addEventListener("click", () => {
  sessionStorage.removeItem(STORAGE_KEY);

  window.location.href = "./type-users.html";
});

// =====================================
// رویداد ثبت‌نام
// =====================================

registrationButton.addEventListener("click", () => {
  goToRegistration();
});

// =====================================
// شروع بازی
// =====================================

loadProgress();
updateHeader();

onAuthStateChanged(auth, async (currentUser) => {
  user = currentUser;
  if (user) {
  registrationMessage.hidden = true;
  }

  if (user) {
    try {
      const userRef = doc(db, "users", user.uid);
      const snapshot = await getDoc(userRef);

      if (snapshot.exists()) {
        const data = snapshot.data();

        if (Array.isArray(data.inviteAnswers)) {
          answers = data.inviteAnswers;
        }

        if (typeof data.inviteScore === "number") {
          score = data.inviteScore;
        }
      }
    } catch (error) {
      console.error("خطا در دریافت پروفایل:", error);
    }
  }

  updateHeader();

  if (currentQuestion >= inviteQuestions.length) {
    finishGame();
  } else {
    showQuestion();
  }
});


