import { getCurrentUser, apiFetch } from "./auth-client.js";

// عناصر صفحه
const loadingMessage = document.getElementById("loadingMessage");
const roomContent = document.getElementById("roomContent");
const roomMessage = document.getElementById("roomMessage");

const myAvatar = document.getElementById("myAvatar");
const myName = document.getElementById("myName");
const opponentAvatar = document.getElementById("opponentAvatar");
const opponentName = document.getElementById("opponentName");

const stageNumber = document.getElementById("stageNumber");
const stageTitle = document.getElementById("stageTitle");
const progressBar = document.getElementById("progressBar");
const questionCounter = document.getElementById("questionCounter");

const questionText = document.getElementById("questionText");
const answerOptions = document.getElementById("answerOptions");
const customAnswerContainer = document.getElementById("customAnswerContainer");
const customAnswer = document.getElementById("customAnswer");

const submitAnswerButton = document.getElementById("submitAnswerButton");
const answerMessage = document.getElementById("answerMessage");
const waitingSection = document.getElementById("waitingSection");

// وضعیت بازی
let currentUser = null;
let challengeId = null;

let stage = 1;
let questionIndex = 0;

let selectedAnswer = null;
let decisionAnswer = null;

let myFinished = false;
let resultAvailable = false;
let isSubmitting = false;

let polling = null;
let resultButton = null;

// گزینه‌های پاسخ
const answerChoices = [
  "کاملاً موافقم.",
  "اول درباره‌اش صحبت می‌کنم.",
  "بستگی به شرایط داره.",
  "جواب خودم رو می‌نویسم."
];

// سؤال‌های چهار مرحله
const stages = [
  {
    title: "شروع آشنایی",
    questions: [
      "اگر طرف مقابل همیشه دیر جواب بده، چه واکنشی نشون می‌دی؟",
      "اگر چند بار پشت سر هم ازت بخواد براش عکس بفرستی، نظرت چیه؟",
      "اگر همیشه تو شروع‌کننده گفتگو باشی، چیکار می‌کنی؟",
      "اگر درست لحظه آخر قرار دوستانه رو کنسل کنه، واکنشت چیه؟"
    ]
  },
  {
    title: "یخ‌ها آب می‌شن",
    questions: [
      "اگر شوخی طرف مقابل از حد و مرزت عبور کنه، چطور برخورد می‌کنی؟",
      "اگر مدام بخواد بدونه کجا هستی و با چه کسی وقت می‌گذرونی، چه حسی داری؟",
      "اگر یک موضوع خصوصی رو بدون اجازه‌ات برای دیگران تعریف کنه، چه واکنشی داری؟",
      "اگر ببینی با بقیه خیلی صمیمی‌تر از تو رفتار می‌کنه، چطور برخورد می‌کنی؟"
    ]
  },
  {
    title: "دیگه غریبه نیستید",
    questions: [
      "اگر یک روز خیلی بد داشته باشی، ترجیح می‌دی طرف مقابل چطور کنارت باشه؟",
      "اگر یک موضوع شخصی و مهم رو باهات در میون بذاره، چطور واکنش نشون می‌دی؟",
      "اگر سر یک موضوع مهم اختلاف نظر داشته باشید، چطور حلش می‌کنی؟",
      "اگر نصف شب برای صحبت درباره یک مشکل سراغت بیاد، چه برخوردی داری؟"
    ]
  },
  {
    title: "بدون فیلتر",
    questions: [
      "اگر درباره یکی از تجربه‌های سخت گذشته‌ات سؤال کنه، چقدر راحت صحبت می‌کنی؟",
      "اگر گاهی به تنهایی و فضای شخصی نیاز داشته باشی، چطور مطرحش می‌کنی؟",
      "اگر ازت بخواد صادقانه یکی از نقاط ضعفت رو بگی، چه واکنشی داری؟",
      "اگر بخواید شناخت بیشتری از هم پیدا کنید، چه پیشنهادی داری؟"
    ]
  }
];

const DECISION_QUESTION =
  "حالا که این مرحله رو پشت سر گذاشتی، دوست داری مرحله بعدی شناخت رو با این شخص ادامه بدی؟";

// =====================================
// سیستم پیام‌های واکنشی
// =====================================

let popupTimeout = null;

const popupOverlay = document.createElement("div");
popupOverlay.className = "quiz-popup-overlay";
popupOverlay.setAttribute("aria-hidden", "true");

popupOverlay.innerHTML = `
  <div class="quiz-popup">
    <div class="quiz-popup-emoji"></div>
    <h2 class="quiz-popup-title"></h2>
    <p class="quiz-popup-message"></p>
  </div>
`;

document.body.appendChild(popupOverlay);

function showChallengePopup(emoji, title, message) {
  const emojiElement = popupOverlay.querySelector(".quiz-popup-emoji");
  const titleElement = popupOverlay.querySelector(".quiz-popup-title");
  const messageElement = popupOverlay.querySelector(".quiz-popup-message");

  emojiElement.textContent = emoji;
  titleElement.textContent = title;
  messageElement.textContent = message;

  clearTimeout(popupTimeout);

  popupOverlay.classList.remove("show");

  void popupOverlay.offsetWidth;

  popupOverlay.classList.add("show");
  popupOverlay.setAttribute("aria-hidden", "false");

  popupTimeout = setTimeout(() => {
    popupOverlay.classList.remove("show");
    popupOverlay.setAttribute("aria-hidden", "true");
  }, 2000);
}

function getAnswerReaction(index) {
  const reactions = [
    [
      "🤔",
      "جالبه!",
      "این واکنش می‌تونه چیزهای زیادی درباره طرز فکرت بگه."
    ],
    [
      "💬",
      "اهل گفت‌وگویی!",
      "به نظر می‌رسه قبل از قضاوت، دوست داری حرف بزنی."
    ],
    [
      "🧠",
      "منطقیه!",
      "همیشه همه‌چیز به شرایط بستگی داره."
    ],
    [
      "✍️",
      "جواب اختصاصی!",
      "منتظریم نظر واقعی خودت رو بخونیم."
    ]
  ];

  return reactions[index] || [
    "✨",
    "انتخاب ثبت شد!",
    "بریم ببینیم انتخاب بعدیت چیه."
  ];
}

// =====================================
// ارتباط با API (احراز هویت با کوکی نشست)
// =====================================

async function apiRequest(url, options = {}) {
  const response = await apiFetch(url, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {})
    }
  });

  let data = null;

  try {
    data = await response.json();
  } catch (error) {
    // سرور جواب JSON نداده
  }

  if (!response.ok || !data) {
    throw new Error(data?.message || "خطا در ارتباط با سرور");
  }

  return data;
}

// نمایش پیام
function showMessage(element, text, color = "#999") {
  element.textContent = text;
  element.style.color = color;
}

// خوندن امن از sessionStorage
function readSession(key) {
  try {
    return JSON.parse(sessionStorage.getItem(key) || "null");
  } catch (error) {
    return null;
  }
}

// آماده‌سازی دکمه نتیجه
function createResultButton() {
  if (resultButton) return;

  resultButton = document.createElement("button");
  resultButton.type = "button";
  resultButton.textContent = "مشاهده نتیجه چالش";
  resultButton.className = "result-button";

  resultButton.addEventListener("click", () => {
    if (!resultAvailable) return;

    window.location.href =
      `./challenge-result.html?challengeId=${encodeURIComponent(challengeId)}`;
  });

  waitingSection.appendChild(resultButton);
  resultButton.hidden = true;
}

// آماده‌سازی اتاق
async function initializeRoom() {
  const accepted = readSession("acceptedChallenge");
  const setup = readSession("challengeSetup");

  challengeId =
    accepted?.challengeId ||
    setup?.challengeId;

  if (!challengeId) {
    throw new Error("اطلاعات چالش پیدا نشد. دوباره وارد چالش شو.");
  }

  const data = await apiRequest(
    `/api/challenge/room?challengeId=${encodeURIComponent(challengeId)}`
  );

  const opponent = data.opponent || {};
  const progress = data.challenge.myProgress || {};

  myName.textContent = "تو";
  myAvatar.textContent = "؟";

  opponentName.textContent =
    `${opponent.firstName || ""} ${opponent.lastName || ""}`.trim() ||
    "بازیکن دوم";

  opponentAvatar.textContent =
    opponent.firstName?.charAt(0) || "؟";

  stage = progress.currentStage || 1;
  questionIndex = progress.currentQuestion || 0;

  myFinished =
    progress.completed === true ||
    progress.stopped === true;

  resultAvailable =
    data.challenge.resultAvailable === true;

  createResultButton();

  loadingMessage.hidden = true;
  roomContent.hidden = false;

  if (myFinished) {
    showFinishedState();
  } else {
    renderQuestion();
  }

  updateResultAvailability();
  startPolling();
}

// نمایش سؤال
function renderQuestion() {
  const currentStage = stages[stage - 1];

  if (!currentStage) {
    showMessage(roomMessage, "اطلاعات مرحله معتبر نیست.", "#ff4058");
    return;
  }

  selectedAnswer = null;
  decisionAnswer = null;

  stageNumber.textContent = `مرحله ${stage} از ۴`;
  stageTitle.textContent = currentStage.title;

  questionCounter.textContent =
    questionIndex === 4
      ? "تصمیم نهایی این مرحله"
      : `سؤال ${questionIndex + 1} از ۴`;

  const completedQuestions =
    (stage - 1) * 5 + questionIndex + 1;

  progressBar.style.width =
    `${Math.min(completedQuestions / 20 * 100, 100)}%`;

  answerOptions.innerHTML = "";

  customAnswer.value = "";
  customAnswer.disabled = false;
  customAnswerContainer.hidden = true;

  submitAnswerButton.hidden = false;
  submitAnswerButton.disabled = true;
  submitAnswerButton.textContent = "ثبت جواب";

  waitingSection.hidden = true;

  showMessage(answerMessage, "");
  showMessage(roomMessage, "");

  if (questionIndex === 4) {
    renderDecisionQuestion();
  } else {
    renderNormalQuestion(currentStage.questions[questionIndex]);
  }
}

// نمایش سؤال معمولی
function renderNormalQuestion(question) {
  questionText.textContent = question;

  answerChoices.forEach((choice, index) => {
    const button = document.createElement("button");

    button.type = "button";
    button.className = "answer-option";
    button.textContent = choice;

    button.addEventListener("click", () => {
      selectedAnswer = String(index);

      const reaction = getAnswerReaction(index);

      showChallengePopup(
        reaction[0],
        reaction[1],
        reaction[2]
      );

      answerOptions.querySelectorAll("button")
        .forEach(item => item.classList.remove("selected"));

      button.classList.add("selected");

      customAnswerContainer.hidden = index !== 3;

      submitAnswerButton.disabled =
        index === 3
          ? !customAnswer.value.trim()
          : false;
    });

    answerOptions.appendChild(button);
  });

  customAnswer.oninput = () => {
    if (selectedAnswer === "3") {
      submitAnswerButton.disabled =
        !customAnswer.value.trim();
    }
  };
}

// نمایش سؤال تصمیم‌گیری
function renderDecisionQuestion() {
  questionText.textContent = DECISION_QUESTION;

  const decisions = [
    {
      value: "yes",
      label: "آره، بریم مرحله بعد 😈"
    },
    {
      value: "no",
      label: "نه، ترجیح می‌دم همین‌جا تموم کنیم."
    }
  ];

  decisions.forEach(item => {
    const button = document.createElement("button");

    button.type = "button";
    button.className = "answer-option";
    button.textContent = item.label;

    button.addEventListener("click", () => {
      decisionAnswer = item.value;

      if (item.value === "yes") {
        showChallengePopup(
          "🔥",
          "ادامه می‌دیم!",
          "مرحله بعدی منتظر شماست."
        );
      } else {
        showChallengePopup(
          "🤝",
          "تصمیمت محترمه!",
          "شناخت خوب با احترام به انتخاب‌ها شروع می‌شه."
        );
      }

      answerOptions.querySelectorAll("button")
        .forEach(option => option.classList.remove("selected"));

      button.classList.add("selected");

      submitAnswerButton.disabled = false;
    });

    answerOptions.appendChild(button);
  });
}

// ثبت پاسخ
async function submitAnswer() {
  if (isSubmitting || myFinished) return;

  const isDecision = questionIndex === 4;

  let answer;
  let decision = null;

  if (isDecision) {
    if (!decisionAnswer) return;

    decision = decisionAnswer;

    answer = decision === "yes"
      ? "بله، مایلم مرحله بعد رو ادامه بدم."
      : "نه، ترجیح می‌دم چالش همین‌جا متوقف بشه.";
  } else {
    if (selectedAnswer === null) return;

    if (selectedAnswer === "3") {
      answer = customAnswer.value.trim();

      if (!answer) {
        showMessage(
          answerMessage,
          "اول جواب خودت رو بنویس.",
          "#ff4058"
        );
        return;
      }
    } else {
      answer = answerChoices[Number(selectedAnswer)];
    }
  }

  isSubmitting = true;
  submitAnswerButton.disabled = true;

  showMessage(answerMessage, "در حال ثبت جواب...");

  try {
    const data = await apiRequest("/api/challenge/answer", {
      method: "POST",
      body: JSON.stringify({
        challengeId,
        stage,
        questionIndex,
        answer,
        ...(decision ? { decision } : {})
      })
    });

    const progress = data.myProgress || {};

    myFinished =
      progress.completed === true ||
      progress.stopped === true;

    if (myFinished) {
      showFinishedState();
      return;
    }

    if (decision === "yes") {
      stage += 1;
      questionIndex = 0;
    } else if (!isDecision) {
      questionIndex += 1;
    }

    renderQuestion();

  } catch (error) {
    showMessage(answerMessage, error.message, "#ff4058");
    await refreshProgress();

  } finally {
    isSubmitting = false;
  }
}

// دریافت پیشرفت واقعی از سرور
async function refreshProgress() {
  try {
    const data = await apiRequest(
      `/api/challenge/room?challengeId=${encodeURIComponent(challengeId)}`
    );

    const progress = data.challenge.myProgress || {};

    myFinished =
      progress.completed === true ||
      progress.stopped === true;

    resultAvailable =
      data.challenge.resultAvailable === true;

    if (myFinished) {
      showFinishedState();
    } else {
      const nextQuestion = Number.isInteger(progress.nextQuestion)
        ? progress.nextQuestion
        : 0;

      const nextStage = Math.floor(nextQuestion / 5) + 1;
      const nextIndex = nextQuestion % 5;

      if (nextStage !== stage || nextIndex !== questionIndex) {
        stage = nextStage;
        questionIndex = nextIndex;
        renderQuestion();
      }
    }

    updateResultAvailability();

  } catch (error) {
    console.error("Refresh progress error:", error);
  }
}

// نمایش وضعیت پایان مسیر خود کاربر
function showFinishedState() {
  answerOptions.innerHTML = "";
  customAnswerContainer.hidden = true;

  submitAnswerButton.hidden = true;
  waitingSection.hidden = false;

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
      `/api/challenge/state?challengeId=${encodeURIComponent(challengeId)}`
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
