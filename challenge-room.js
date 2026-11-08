import { auth } from "./firebase.js";
import { onAuthStateChanged } from "firebase/auth";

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

let polling = null;
let isSubmitting = false;

// گزینه‌های پاسخ سؤال‌های معمولی
const answerChoices = [
  "کاملاً موافقم.",
  "اول درباره‌اش صحبت می‌کنم.",
  "بستگی به شرایط داره.",
  "جواب خودم رو می‌نویسم."
];

// سؤال‌های بازی
// هر مرحله ۴ سؤال معمولی دارد.
// سؤال پنجم هر مرحله، تصمیم ادامه یا توقف است.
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

// ارتباط با سرور
async function apiRequest(url, options = {}) {
  const token = await currentUser.getIdToken();

  const response = await fetch(url, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      ...(options.headers || {})
    }
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "خطا در ارتباط با سرور");
  }

  return data;
}

// نمایش پیام
function showMessage(element, text, color = "#999") {
  element.textContent = text;
  element.style.color = color;
}

// تبدیل شماره سؤال به مرحله و سؤال
function getPosition(nextQuestion) {
  return {
    stage: Math.floor(nextQuestion / 5) + 1,
    questionIndex: nextQuestion % 5
  };
}

// آماده‌سازی اتاق
async function initializeRoom(user) {
  currentUser = user;

  const accepted = JSON.parse(
    sessionStorage.getItem("acceptedChallenge") || "null"
  );

  const setup = JSON.parse(
    sessionStorage.getItem("challengeSetup") || "null"
  );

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

  loadingMessage.hidden = true;
  roomContent.hidden = false;

  if (myFinished) {
    showFinishedState();
  } else {
    renderQuestion();
  }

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

    const progress = data.myProgress || data.progress || {};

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

    showMessage(
      answerMessage,
      "جوابت با موفقیت ثبت شد 🔒",
      "#4caf83"
    );

  } catch (error) {
    showMessage(
      answerMessage,
      error.message,
      "#ff4058"
    );

    // اگر سرور پاسخ را قبلاً ثبت کرده باشد،
    // وضعیت واقعی را دوباره دریافت می‌کنیم.
    await refreshProgress();

  } finally {
    isSubmitting = false;
  }
}

// دریافت وضعیت جدید از سرور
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
      return;
    }

    const nextQuestion = Number.isInteger(progress.nextQuestion)
      ? progress.nextQuestion
      : 0;

    const position = getPosition(nextQuestion);

    if (
      position.stage !== stage ||
      position.questionIndex !== questionIndex
    ) {
      stage = position.stage;
      questionIndex = position.questionIndex;
      renderQuestion();
    }

  } catch (error) {
    console.error("Refresh progress error:", error);
  }
}

// وضعیت پایان مسیر خود کاربر
function showFinishedState() {
  clearInterval(polling);

  answerOptions.innerHTML = "";
  customAnswerContainer.hidden = true;

  submitAnswerButton.hidden = true;
  waitingSection.hidden = false;

  questionText.textContent = "مسیر تو در این چالش به پایان رسید.";

  if (questionCounter) {
    questionCounter.textContent = "پایان مسیر";
  }

  progressBar.style.width = "100%";

  waitingSection.querySelector("h3").textContent =
    "جواب‌هات ثبت شدن 🔒";

  waitingSection.querySelector("p").textContent =
    "پیشرفت تو ذخیره شده. وقتی نفر دوم هم مسیر خودش رو به پایان برسونه، نتیجه چالش در دسترس قرار می‌گیره.";

  showMessage(
    roomMessage,
    "می‌تونی بعداً دوباره وارد این چالش بشی.",
    "#4caf83"
  );
}

// بررسی وضعیت نفر دوم
async function checkChallengeState() {
  try {
    const data = await apiRequest(
      `/api/challenge/state?challengeId=${encodeURIComponent(challengeId)}`
    );

    resultAvailable =
      data.resultAvailable === true ||
      data.bothFinished === true;

    const myProgress =
      data.myProgress ||
      data.challenge?.myProgress ||
      {};

    if (
      myProgress.completed === true ||
      myProgress.stopped === true
    ) {
      myFinished = true;
      showFinishedState();
      return;
    }

    const nextQuestion = Number.isInteger(myProgress.nextQuestion)
      ? myProgress.nextQuestion
      : null;

    if (nextQuestion !== null) {
      const position = getPosition(nextQuestion);

      if (
        position.stage !== stage ||
        position.questionIndex !== questionIndex
      ) {
        stage = position.stage;
        questionIndex = position.questionIndex;
        renderQuestion();
      }
    }

    if (resultAvailable) {
      showMessage(
        roomMessage,
        "هر دو نفر مسیر خودشون رو به پایان رسوندن. نتیجه چالش آماده است.",
        "#4caf83"
      );
    }

  } catch (error) {
    console.error("Challenge state error:", error);
  }
}

// بررسی دوره‌ای وضعیت
function startPolling() {
  if (polling) clearInterval(polling);

  polling = setInterval(() => {
    checkChallengeState();
  }, 5000);
}

// اتصال دکمه ثبت جواب
submitAnswerButton.addEventListener("click", submitAnswer);

// بررسی ورود کاربر
onAuthStateChanged(auth, async user => {
  if (!user) {
    window.location.href = "./login.html";
    return;
  }

  try {
    await initializeRoom(user);
  } catch (error) {
    loadingMessage.textContent = error.message;
  }
});

// پاک‌سازی هنگام خروج
window.addEventListener("beforeunload", () => {
  if (polling) clearInterval(polling);
});
