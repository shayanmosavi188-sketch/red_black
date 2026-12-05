import { getCurrentUser, apiFetch } from "./auth-client.js";
import { inviteQuestions, getInviteQuestion } from "./point-invit.js";

// =====================================
// عناصر صفحه
// =====================================

const profilePercentage = document.getElementById("profilePercentage");
const profileProgressBar = document.getElementById("profileProgressBar");
const profileProgressText = document.getElementById("profileProgressText");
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

const STORAGE_KEY = "redBlackInviteProgress";
const RETURN_KEY = "redBlackRegistrationReturn";

// بعد از جواب دادن به سؤال ۴، مهمان باید ثبت‌نام کنه
const REGISTRATION_GATE = 4;

const POINTS_PER_ANSWER = 10;
const SECOND_CHANCE_COST = 40;

let currentQuestion = 0;
let coins = 100;

let user = null;
let selectedAnswer = null;
let isSaving = false;
let gameFinished = false;

let answers = [];
let usedTools = [];

// امتیاز همیشه از روی تعداد جواب‌ها حساب می‌شه (سرور هم همین‌طور حساب می‌کنه)
function getScore() {
  return answers.length * POINTS_PER_ANSWER;
}

const fa = value => Number(value).toLocaleString("fa-IR");

// =====================================
// جواب‌های معتبر (بر اساس جدول سؤال‌ها)
// =====================================

function toAnswer(questionId, optionId) {
  const question = getInviteQuestion(questionId);

  if (!question) return null;

  const option = question.options.find(item => item.id === optionId);

  if (!option) return null;

  return {
    questionId: question.id,
    category: question.category,
    optionId: option.id,
    optionText: option.text
  };
}

function sanitizeAnswers(list) {
  if (!Array.isArray(list)) return [];

  const seen = new Set();
  const result = [];

  list.forEach(item => {
    const answer = toAnswer(item?.questionId, item?.optionId);

    if (answer && !seen.has(answer.questionId)) {
      seen.add(answer.questionId);
      result.push(answer);
    }
  });

  return result;
}

function findAnswer(questionId) {
  return answers.find(answer => answer.questionId === questionId) || null;
}

// اولین سؤالی که هنوز جواب داده نشده
function firstUnansweredIndex() {
  const index = inviteQuestions.findIndex(
    question => !findAnswer(question.id)
  );

  return index === -1 ? inviteQuestions.length : index;
}

// =====================================
// ذخیره و بازیابی پیشرفت (روی همین دستگاه)
// =====================================

function saveProgress() {
  try {
    sessionStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        currentQuestion,
        coins,
        answers: answers.map(answer => ({
          questionId: answer.questionId,
          optionId: answer.optionId
        })),
        usedTools
      })
    );
  } catch (error) {
    console.warn("ذخیره‌ی پیشرفت انجام نشد:", error);
  }
}

function loadProgress() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(STORAGE_KEY));

    if (!saved || typeof saved !== "object") return;

    answers = sanitizeAnswers(saved.answers);

    currentQuestion = Number.isInteger(saved.currentQuestion)
      ? Math.max(0, saved.currentQuestion)
      : 0;

    coins = Number.isFinite(saved.coins) ? Math.max(0, saved.coins) : 100;

    usedTools = Array.isArray(saved.usedTools)
      ? saved.usedTools.filter(tool => typeof tool === "string")
      : [];
  } catch (error) {
    console.error("خطا در بازیابی اطلاعات:", error);
  }
}

// =====================================
// درصد تکمیل پروفایل
// =====================================

function updateProfileProgress() {
  const total = inviteQuestions.length;
  const completed = answers.length;

  const percentage = Math.round((completed / total) * 100);

  profilePercentage.textContent = `${fa(percentage)}٪`;
  profileProgressBar.style.width = `${percentage}%`;

  profileProgressText.textContent =
    `${fa(completed)} از ${fa(total)} سؤال پاسخ داده شده`;

  return percentage;
}

// =====================================
// به‌روزرسانی اطلاعات نمایشی
// =====================================

function updateHeader() {
  myScore.textContent = fa(getScore());
  myCoins.textContent = `${fa(coins)} 🪙`;

  updateProfileProgress();
}

// =====================================
// نمایش سؤال
// =====================================

function showRegistrationWall() {
  registrationMessage.hidden = false;
  nextQuestion.hidden = true;
}

function showQuestion() {
  if (currentQuestion >= inviteQuestions.length) {
    finishGame();
    return;
  }

  // مهمان بیشتر از سؤال ۴ جلو نمی‌ره (رفرش هم دورش نمی‌زنه)
  if (!user && currentQuestion >= REGISTRATION_GATE) {
    updateHeader();
    showRegistrationWall();
    return;
  }

  selectedAnswer = null;

  const question = inviteQuestions[currentQuestion];

  questionCategory.textContent = question.category;
  questionText.textContent = question.title;

  questionNumber.textContent =
    `سؤال ${fa(currentQuestion + 1)} از ${fa(inviteQuestions.length)}`;

  const existing = findAnswer(question.id);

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

    // سؤالی که قبلاً جواب داده شده، قفل و انتخاب‌شده نشون داده می‌شه
    if (existing) {
      button.disabled = true;

      if (existing.optionId === option.id) {
        button.classList.add("selected");
      }
    }

    answersGrid.appendChild(button);
  });

  if (existing) {
    selectedAnswer = existing;
    gameMessage.textContent = "این سؤال رو قبلاً جواب دادی.";
    nextQuestion.hidden = false;
  } else {
    gameMessage.textContent = "";
    nextQuestion.hidden = true;
  }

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

  selectedAnswer = toAnswer(question.id, option.id);

  answersGrid.querySelectorAll(".answer-option").forEach(button => {
    button.disabled = true;

    if (button.dataset.optionId === option.id) {
      button.classList.add("selected");
    }
  });

  answers = answers.filter(answer => answer.questionId !== question.id);
  answers.push(selectedAnswer);

  gameMessage.textContent = "پاسخت ثبت شد!";
  nextQuestion.hidden = false;

  updateHeader();
  saveProgress();

  await saveAnswers();
}

// =====================================
// ذخیره‌ی پاسخ‌ها روی سرور
// =====================================

async function saveAnswers() {
  if (!user) return;

  try {
    isSaving = true;

    const response = await apiFetch("/api/profile?action=invite", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        answers: answers.map(answer => ({
          questionId: answer.questionId,
          optionId: answer.optionId
        }))
      })
    });

    let result = null;

    try {
      result = await response.json();
    } catch (parseError) {
      // سرور جواب JSON نداده
    }

    if (!response.ok || !result?.success) {
      throw new Error(result?.message || "ذخیره انجام نشد.");
    }
  } catch (error) {
    console.error("خطا در ذخیره پاسخ‌ها:", error);

    gameMessage.textContent =
      "ذخیره آنلاین انجام نشد؛ پیشرفت فعلاً روی همین دستگاه باقی می‌ماند.";
  } finally {
    isSaving = false;
  }
}

// پاسخ‌های ذخیره‌شده‌ی سرور با پاسخ‌های همین دستگاه ادغام می‌شن
// (سرور مرجعه؛ جواب‌هایی که مهمان قبل از ثبت‌نام داده اضافه می‌شن)
async function mergeServerAnswers() {
  const response = await apiFetch("/api/profile?action=invite");

  let result = null;

  try {
    result = await response.json();
  } catch (parseError) {
    // سرور جواب JSON نداده
  }

  if (!response.ok || !result?.success) {
    throw new Error(result?.message || "دریافت پاسخ‌های ذخیره‌شده ناموفق بود.");
  }

  const serverAnswers = sanitizeAnswers(result.answers);
  const serverIds = new Set(serverAnswers.map(answer => answer.questionId));

  const localOnly = answers.filter(
    answer => !serverIds.has(answer.questionId)
  );

  answers = [...serverAnswers, ...localOnly];

  // به اولین سؤال بی‌جواب می‌ریم تا سؤال جواب‌داده‌شده دوباره امتیاز نده
  currentQuestion = Math.max(currentQuestion, firstUnansweredIndex());

  saveProgress();

  if (localOnly.length > 0) {
    await saveAnswers();
  }
}

// =====================================
// سؤال بعدی
// =====================================

nextQuestion.addEventListener("click", () => {
  if (selectedAnswer === null || isSaving) return;

  currentQuestion++;

  saveProgress();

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

secondChance.addEventListener("click", async () => {
  if (gameFinished || isSaving) return;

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

  if (coins < SECOND_CHANCE_COST) {
    gameMessage.textContent =
      "سکه کافی نداری!";
    return;
  }

  coins -= SECOND_CHANCE_COST;

  answers = answers.filter(
    answer => answer.questionId !== inviteQuestions[currentQuestion].id
  );

  selectedAnswer = null;
  usedTools.push("secondChance");

  saveProgress();

  showQuestion();

  gameMessage.textContent =
    "حالا می‌تونی دوباره جواب بدی!";

  await saveAnswers();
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
    `${fa(answers.length)} پاسخ ثبت‌شده`;

  answersGrid.innerHTML = "";

  const percentage = updateProfileProgress();
  updateHeader();

  gameMessage.textContent =
    `امتیاز نهایی تو: ${fa(getScore())} | تکمیل پروفایل: ${fa(percentage)}٪`;

  nextQuestion.hidden = true;

  saveProgress();

  await saveAnswers();
}

// =====================================
// انتقال به ثبت‌نام با حفظ مسیر بازگشت
// =====================================

function goToRegistration() {
  saveProgress();

  try {
    sessionStorage.setItem(RETURN_KEY, "invite.html");
  } catch (error) {
    console.warn(error);
  }

  window.location.href = "./index.html";
}

// =====================================
// خروج از بازی
// =====================================

exitGame.addEventListener("click", () => {
  try {
    sessionStorage.removeItem(STORAGE_KEY);
  } catch (error) {
    console.warn(error);
  }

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

// کسی که لینک دعوت رو فرستاده (?ref=شناسه) برای استفاده‌ی بعدی نگه داشته می‌شه
function rememberInviter() {
  try {
    const ref = new URLSearchParams(window.location.search).get("ref");

    if (ref && /^[a-z0-9_]{3,30}$/.test(ref.toLowerCase())) {
      const inviter = ref.toLowerCase();

      sessionStorage.setItem("redBlackInviter", inviter);

      // فقط یک بار برای هر لینک (تا با رفرش صفحه چند اعلان ساخته نشه)
      if (sessionStorage.getItem("redBlackInviteVisitSent") !== inviter) {
        sessionStorage.setItem("redBlackInviteVisitSent", inviter);

        fetch("/api/profile?action=invite_visit", {
          method: "POST",
          credentials: "same-origin",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ref: inviter })
        }).catch(() => {});
      }
    }
  } catch (error) {
    console.warn(error);
  }
}

async function initializeGame() {
  rememberInviter();
  loadProgress();

  try {
    user = await getCurrentUser();
  } catch (error) {
    // مشکل شبکه یا سرور؛ فعلاً به‌صورت مهمان ادامه می‌دیم
    console.error("خطا در بررسی ورود:", error);
    user = null;
  }

  if (user) {
    registrationMessage.hidden = true;

    try {
      await mergeServerAnswers();
    } catch (error) {
      console.error("خطا در دریافت پروفایل:", error);

      gameMessage.textContent =
        "پاسخ‌های ذخیره‌شده‌ات دریافت نشد؛ بازی با اطلاعات همین دستگاه ادامه پیدا می‌کنه.";
    }
  }

  updateHeader();

  if (currentQuestion >= inviteQuestions.length) {
    finishGame();
  } else {
    showQuestion();
  }
}

initializeGame();
