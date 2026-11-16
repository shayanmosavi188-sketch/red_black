
import { auth, db } from "./firebase.js";
import {
  doc,
  getDoc,
  updateDoc
} from "firebase/firestore";
import { onAuthStateChanged } from "firebase/auth";

// =====================================
// مجموعه سؤال‌ها
// =====================================

const questions = [
  {
    category: "شخصیت‌شناسی",
    question: "در یک جمع جدید معمولاً چه‌کار می‌کنی؟",
    options: [
      "اول فضا رو بررسی می‌کنم",
      "سریع سر صحبت رو باز می‌کنم",
      "منتظر می‌مونم یکی شروع کنه",
      "با همه ارتباط می‌گیرم"
    ]
  },
  {
    category: "سبک زندگی",
    question: "برای یک روز آزاد کدوم رو انتخاب می‌کنی؟",
    options: [
      "فیلم و استراحت",
      "بیرون رفتن",
      "یادگیری یک چیز جدید",
      "وقت گذروندن با دوستان"
    ]
  },
  {
    category: "ویژگی‌های شخصیتی",
    question: "کدوم ویژگی برات مهم‌تره؟",
    options: [
      "صداقت",
      "شوخ‌طبعی",
      "مسئولیت‌پذیری",
      "مهربونی"
    ]
  },
  {
    category: "ردفلگ",
    question: "کدوم رفتار رو کمتر تحمل می‌کنی؟",
    options: [
      "دروغ گفتن",
      "بی‌احترامی",
      "کنترل‌گری",
      "بی‌توجهی"
    ]
  },
  {
    category: "شخصیت‌شناسی",
    question: "وقتی مشکلی پیش میاد چه‌کار می‌کنی؟",
    options: [
      "مستقیم حلش می‌کنم",
      "اول فکر می‌کنم",
      "با کسی مشورت می‌کنم",
      "کمی زمان می‌خوام"
    ]
  },
  {
    category: "سبک زندگی",
    question: "کدوم برنامه رو بیشتر دوست داری؟",
    options: [
      "سفر",
      "طبیعت‌گردی",
      "بازی و سرگرمی",
      "خانه و آرامش"
    ]
  },
  {
    category: "ویژگی‌های شخصیتی",
    question: "در تصمیم‌گیری بیشتر به چی توجه می‌کنی؟",
    options: [
      "منطق",
      "احساس",
      "تجربه",
      "نظر دیگران"
    ]
  },
  {
    category: "ردفلگ",
    question: "کدوم رفتار برات آزاردهنده‌تره؟",
    options: [
      "بدقولی",
      "غرور بیش از حد",
      "پنهان‌کاری",
      "قضاوت کردن"
    ]
  },
  {
    category: "شخصیت‌شناسی",
    question: "بیشتر چه‌جور آدمی هستی؟",
    options: [
      "آروم",
      "پرانرژی",
      "درون‌گرا",
      "اجتماعی"
    ]
  },
  {
    category: "ویژگی‌های شخصیتی",
    question: "چه چیزی بیشتر خوشحالت می‌کنه؟",
    options: [
      "موفقیت",
      "تجربه‌های جدید",
      "آرامش",
      "ارتباط خوب با دیگران"
    ]
  }
];

// =====================================
// عناصر HTML
// =====================================

const scoreElement = document.getElementById("myScore");
const coinsElement = document.getElementById("myCoins");

const categoryElement = document.getElementById("questionCategory");
const questionElement = document.getElementById("questionText");
const numberElement = document.getElementById("questionNumber");

const answersGrid = document.getElementById("answersGrid");
const messageElement = document.getElementById("gameMessage");

const nextButton = document.getElementById("nextQuestion");

const peopleButton = document.getElementById("peopleAnswers");
const removeButton = document.getElementById("removeOptions");
const secondButton = document.getElementById("secondChance");

const exitButton = document.getElementById("exitGame");

// =====================================
// وضعیت بازی
// =====================================

let currentQuestion = 0;
let score = 0;
let coins = 100;

let selectedAnswer = null;
let user = null;

let registrationChecked = false;
let isSaving = false;
let isExiting = false;

let answers = [];

let usedTools = new Set();

// =====================================
// ذخیره موقت بازی
// =====================================

const STORAGE_KEY = "redBlackInviteProgress";

function saveProgress() {
  const progress = {
    currentQuestion,
    score,
    coins,
    answers,
    usedTools: [...usedTools]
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
    const data = JSON.parse(saved);

    currentQuestion = data.currentQuestion ?? 0;
    score = data.score ?? 0;
    coins = data.coins ?? 100;

    answers = data.answers ?? [];

    usedTools = new Set(data.usedTools ?? []);

  } catch (error) {
    console.error("خطا در بازیابی بازی:", error);
  }
}

// =====================================
// بروزرسانی امتیاز و سکه
// =====================================

function updateHeader() {
  scoreElement.textContent =
    score.toLocaleString("fa-IR");

  coinsElement.textContent =
    `${coins.toLocaleString("fa-IR")} 🪙`;
}

// =====================================
// نمایش سؤال
// =====================================

function showQuestion() {
  if (currentQuestion >= questions.length) {
    finishGame();
    return;
  }

  const question = questions[currentQuestion];

  selectedAnswer = null;

  categoryElement.textContent = question.category;
  questionElement.textContent = question.question;

  numberElement.textContent =
    `سؤال ${currentQuestion + 1} از ${questions.length}`;

  answersGrid.innerHTML = "";

  question.options.forEach((option, index) => {
    const button = document.createElement("button");

    button.className = "answer-option";
    button.textContent = option;

    button.addEventListener("click", () => {
      selectAnswer(index, button);
    });

    answersGrid.appendChild(button);
  });

  nextButton.hidden = true;
  messageElement.textContent = "";

  updateHeader();
}

// =====================================
// انتخاب پاسخ
// =====================================

async function selectAnswer(index, button) {
  if (
    selectedAnswer !== null ||
    isSaving ||
    isExiting
  ) return;

  selectedAnswer = index;
  isSaving = true;

  const question = questions[currentQuestion];

  answers.push({
    questionIndex: currentQuestion,
    question: question.question,
    category: question.category,
    selectedIndex: index,
    selectedOption: question.options[index],
    answeredAt: new Date().toISOString()
  });

  button.classList.add("selected");

  answersGrid.querySelectorAll("button").forEach(item => {
    item.disabled = true;
  });

  score += 10;

  updateHeader();
  saveProgress();

  try {
    if (user && registrationChecked) {
      await saveAnswers();
    }

    messageElement.textContent = "پاسخت ثبت شد! 🎉";
    nextButton.hidden = false;

  } catch (error) {
    console.error("خطا در ذخیره پاسخ:", error);

    answers.pop();

    selectedAnswer = null;
    score -= 10;

    answersGrid.querySelectorAll("button").forEach(item => {
      item.disabled = false;
      item.classList.remove("selected");
    });

    messageElement.textContent =
      "ذخیره پاسخ انجام نشد. دوباره تلاش کن.";

    saveProgress();

  } finally {
    isSaving = false;
  }
}

// =====================================
// ذخیره پاسخ‌ها در Firestore
// =====================================

async function saveAnswers() {
  if (!user) return;

  const userRef = doc(db, "users", user.uid);

  await updateDoc(userRef, {
    inviteAnswers: answers,
    inviteScore: score,
    inviteUpdatedAt: new Date().toISOString()
  });
}

// =====================================
// بررسی ثبت‌نام بعد از سؤال چهارم
// =====================================

async function checkRegistration() {
  if (currentQuestion !== 4 || registrationChecked) {
    return true;
  }

  saveProgress();

  if (!user) {
    sessionStorage.setItem("returnToInvite", "true");

    window.location.href = "./index.html";
    return false;
  }

  try {
    const userRef = doc(db, "users", user.uid);

    const userSnapshot = await getDoc(userRef);

    const userData = userSnapshot.exists()
      ? userSnapshot.data()
      : {};

    if (!userData.isRegistered) {
      sessionStorage.setItem("returnToInvite", "true");

      window.location.href = "./index.html";
      return false;
    }

    registrationChecked = true;

    await saveAnswers();

    return true;

  } catch (error) {
    console.error("خطا در بررسی ثبت‌نام:", error);

    messageElement.textContent =
      "بررسی وضعیت ثبت‌نام انجام نشد.";

    return false;
  }
}

// =====================================
// رفتن به سؤال بعدی
// =====================================

nextButton.addEventListener("click", async () => {
  if (
    selectedAnswer === null ||
    isSaving ||
    isExiting
  ) return;

  currentQuestion++;

  if (currentQuestion === 4) {
    const canContinue = await checkRegistration();

    if (!canContinue) return;
  }

  saveProgress();
  showQuestion();
});

// =====================================
// ابزار جواب‌های مردم
// =====================================

peopleButton.addEventListener("click", () => {
  if (usedTools.has("people")) return;

  messageElement.textContent =
    "هنوز آمار واقعی پاسخ‌ها در دسترس نیست.";
});

// =====================================
// ابزار حذف دو گزینه
// =====================================

removeButton.addEventListener("click", () => {
  if (usedTools.has("remove")) return;

  if (selectedAnswer !== null) return;

  if (coins < 40) {
    messageElement.textContent = "سکه کافی نداری!";
    return;
  }

  const buttons = [
    ...answersGrid.querySelectorAll("button")
  ];

  if (buttons.length < 4) return;

  coins -= 40;

  buttons.slice(2).forEach(button => {
    button.disabled = true;
    button.style.opacity = "0.25";
  });

  usedTools.add("remove");

  updateHeader();
  saveProgress();

  messageElement.textContent =
    "دو گزینه کنار گذاشته شدند.";
});

// =====================================
// ابزار شانس مجدد
// =====================================

secondButton.addEventListener("click", () => {
  if (usedTools.has("second")) return;

  if (selectedAnswer === null) {
    messageElement.textContent =
      "اول یک گزینه انتخاب کن.";

    return;
  }

  if (coins < 40) {
    messageElement.textContent = "سکه کافی نداری!";
    return;
  }

  coins -= 40;

  selectedAnswer = null;

  answers.pop();
  score = Math.max(0, score - 10);

  answersGrid.querySelectorAll("button").forEach(button => {
    button.disabled = false;
    button.classList.remove("selected");
    button.style.opacity = "1";
  });

  usedTools.add("second");

  nextButton.hidden = true;

  updateHeader();
  saveProgress();

  messageElement.textContent =
    "حالا می‌تونی دوباره انتخاب کنی.";
});

// =====================================
// خروج از بازی
// =====================================

function exitGame() {
  if (isExiting) return;

  isExiting = true;

  messageElement.textContent =
    "سلیقتو فهمیدم! ❤️";

  sessionStorage.removeItem(STORAGE_KEY);
  sessionStorage.removeItem("returnToInvite");

  setTimeout(() => {
    window.location.href = "./type-users.html";
  }, 1200);
}

// اتصال دکمه خروج

if (exitButton) {
  exitButton.addEventListener("click", () => {
    if (isSaving || isExiting) return;

    exitGame();
  });
}

// =====================================
// پایان بازی
// =====================================

async function finishGame() {
  if (user && registrationChecked) {
    try {
      await saveAnswers();
    } catch (error) {
      console.error(error);
    }
  }

  questionElement.textContent = "بازی تموم شد! 🎉";

  categoryElement.textContent = "نتیجه آزمون";

  numberElement.textContent =
    `${answers.length} پاسخ ثبت شد`;

  answersGrid.innerHTML = "";

  messageElement.textContent =
    "سلیقتو فهمیدم!";

  nextButton.hidden = true;

  saveProgress();
}

// =====================================
// بررسی وضعیت ورود کاربر
// =====================================

onAuthStateChanged(auth, async (currentUser) => {
  user = currentUser;

  loadProgress();

  if (user) {
    try {
      const userRef = doc(db, "users", user.uid);

      const userSnapshot = await getDoc(userRef);

      if (userSnapshot.exists()) {
        const userData = userSnapshot.data();

        if (userData.isRegistered) {
          registrationChecked = true;
        }
      }

    } catch (error) {
      console.error("خطا در دریافت اطلاعات کاربر:", error);
    }
  }

  showQuestion();
});

