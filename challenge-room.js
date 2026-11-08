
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

// اطلاعات بازی
let currentUser = null;
let challengeId = null;
let stage = 1;
let questionIndex = 0;
let selectedAnswer = null;
let myAnswered = false;
let revealed = false;
let polling = null;

// گزینه‌های پاسخ
const answerChoices = [
  "کنسل! این رفتار رو نمی‌پسندم.",
  "اول دلیلشو می‌پرسم.",
  "بستگی داره؛ به شرایط و میزان اعتمادم بستگی داره.",
  "جواب خودم رو می‌نویسم."
];

// سؤال‌های بازی
const stages = [
  {
    title: "شروع آشنایی",
    questions: [
      "اگر طرف مقابل همیشه دیر جواب بده، چه واکنشی نشون می‌دی؟",
      "اگر چند بار پشت سر هم ازت بخواد براش عکس بفرستی، نظرت چیه؟",
      "اگر همیشه تو شروع‌کننده گفتگو باشی، چیکار می‌کنی؟",
      "اگر درست لحظه آخر قرار دوستانه رو کنسل کنه، واکنشت چیه؟",
      "حاضری برای حفظ احترام خودت، حتی اگه طرف مقابل ناراحت بشه، نه بگی؟"
    ]
  },
  {
    title: "یخ‌ها آب می‌شن",
    questions: [
      "اگر شوخی طرف مقابل از حد و مرزت عبور کنه، چطور برخورد می‌کنی؟",
      "اگر مدام بخواد بدونه کجا هستی و با چه کسی وقت می‌گذرونی، چه حسی داری؟",
      "اگر یک موضوع خصوصی رو بدون اجازه‌ات برای دیگران تعریف کنه، چه واکنشی داری؟",
      "اگر ببینی با بقیه خیلی صمیمی‌تر از تو رفتار می‌کنه، چطور برخورد می‌کنی؟",
      "حاضری برای دفاع از مرزهای شخصیت، حتی به قیمت دلخوری طرف مقابل، مخالفت کنی؟"
    ]
  },
  {
    title: "دیگه غریبه نیستید",
    questions: [
      "اگر یک روز خیلی بد داشته باشی، ترجیح می‌دی طرف مقابل چطور کنارت باشه؟",
      "اگر یک موضوع شخصی و مهم رو باهات در میون بذاره، چطور واکنش نشون می‌دی؟",
      "اگر سر یک موضوع مهم اختلاف نظر داشته باشید، چطور حلش می‌کنی؟",
      "اگر نصف شب برای صحبت درباره یک مشکل سراغت بیاد، چه برخوردی داری؟",
      "حاضری یک حقیقت ناراحت‌کننده رو محترمانه بگی، به‌جای اینکه فقط برای راضی نگه داشتن طرف مقابل سکوت کنی؟"
    ]
  },
  {
    title: "بدون فیلتر",
    questions: [
      "اگر درباره یکی از تجربه‌های سخت گذشته‌ات سؤال کنه، چقدر راحت صحبت می‌کنی؟",
      "اگر گاهی به تنهایی و فضای شخصی نیاز داشته باشی، چطور مطرحش می‌کنی؟",
      "اگر ازت بخواد صادقانه یکی از نقاط ضعفت رو بگی، چه واکنشی داری؟",
      "اگر بخواید شناخت بیشتری از هم پیدا کنید، چه پیشنهادی داری؟",
      "حاضری وقتی رفتاری رو اشتباه می‌دونی، حتی با وجود احتمال دلخوری، صادقانه مطرحش کنی؟"
    ]
  }
];

// درخواست به سرور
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

  const opponent = data.opponent;

  myName.textContent = "تو";
  myAvatar.textContent = "؟";

  opponentName.textContent =
    `${opponent.firstName} ${opponent.lastName}`.trim() ||
    "بازیکن دوم";

  opponentAvatar.textContent =
    opponent.firstName?.charAt(0) || "؟";

  stage = data.challenge.currentStage;
  questionIndex = data.challenge.currentQuestion;

  loadingMessage.hidden = true;
  roomContent.hidden = false;

  renderQuestion();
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
  myAnswered = false;
  revealed = false;

  stageNumber.textContent = `مرحله ${stage} از ۴`;
  stageTitle.textContent = currentStage.title;

  questionCounter.textContent =
    `سؤال ${questionIndex + 1} از ۵`;

  progressBar.style.width =
    `${((stage - 1) * 5 + questionIndex + 1) / 20 * 100}%`;

  questionText.textContent =
    currentStage.questions[questionIndex];

  answerOptions.innerHTML = "";

  answerChoices.forEach((choice, index) => {
    const button = document.createElement("button");

    button.type = "button";
    button.className = "answer-option";
    button.textContent = choice;

    button.addEventListener("click", () => {
      if (myAnswered) return;

      selectedAnswer = String(index);

      document.querySelectorAll(".answer-option")
        .forEach(item => item.classList.remove("selected"));

      button.classList.add("selected");

      customAnswerContainer.hidden = index !== 3;

      submitAnswerButton.disabled = false;
    });

    answerOptions.appendChild(button);
  });

  customAnswer.value = "";
  customAnswerContainer.hidden = true;

  submitAnswerButton.disabled = true;
  submitAnswerButton.textContent = "ثبت جواب";

  waitingSection.hidden = true;

  showMessage(answerMessage, "");
  showMessage(roomMessage, "");
}

// ثبت پاسخ
async function submitAnswer() {
  if (selectedAnswer === null || myAnswered) return;

  let answer;

  if (selectedAnswer === "3") {
    answer = customAnswer.value.trim();

    if (!answer) {
      showMessage(answerMessage, "اول جواب خودت رو بنویس.", "#ff4058");
      return;
    }
  } else {
    answer = answerChoices[Number(selectedAnswer)];
  }

  submitAnswerButton.disabled = true;
  showMessage(answerMessage, "در حال ثبت جواب...");

  try {
    await apiRequest("/api/challenge/answer", {
      method: "POST",
      body: JSON.stringify({
        challengeId,
        stage,
        questionIndex,
        answer
      })
    });

    myAnswered = true;

    answerOptions.querySelectorAll("button")
      .forEach(button => button.disabled = true);

    customAnswer.disabled = true;

    submitAnswerButton.hidden = true;
    waitingSection.hidden = false;

    showMessage(
      answerMessage,
      "جوابت با موفقیت ثبت شد 🔒",
      "#4caf83"
    );

    await checkChallengeState();

  } catch (error) {
    submitAnswerButton.disabled = false;

    showMessage(
      answerMessage,
      error.message,
      "#ff4058"
    );
  }
}

// بررسی وضعیت پاسخ‌ها
async function checkChallengeState() {
  try {
    const data = await apiRequest(
      `/api/challenge/state?challengeId=${encodeURIComponent(challengeId)}`
    );

    if (data.stage !== stage || data.questionIndex !== questionIndex) {
      stage = data.stage;
      questionIndex = data.questionIndex;
      renderQuestion();
    }

    if (data.myAnswered) {
      myAnswered = true;
      submitAnswerButton.hidden = true;
      waitingSection.hidden = true;

      answerOptions.querySelectorAll("button")
        .forEach(button => button.disabled = true);

      customAnswer.disabled = true;
    }

    if (data.bothAnswered && !revealed) {
      revealed = true;
      showAnswers(data.answers);
    }

  } catch (error) {
    console.error("State error:", error);
  }
}

// نمایش پاسخ‌های هر دو نفر
function showAnswers(answers) {
  waitingSection.hidden = true;
  answerOptions.innerHTML = "";

  const player1 = document.createElement("div");
  const player2 = document.createElement("div");

  player1.className = "answer-option";
  player2.className = "answer-option";

  player1.textContent =
    `${answers.player1.name}: ${answers.player1.answer}`;

  player2.textContent =
    `${answers.player2.name}: ${answers.player2.answer}`;

  answerOptions.append(player1, player2);

  questionText.textContent = "جواب‌های هر دو نفر مشخص شد! 🎉";

  submitAnswerButton.hidden = false;
  submitAnswerButton.disabled = false;
  submitAnswerButton.textContent = "دیدم، بریم بعدی 😈";

  submitAnswerButton.onclick = confirmAnswers;
}

// تأیید پاسخ‌ها و رفتن به سؤال بعدی
async function confirmAnswers() {
  submitAnswerButton.disabled = true;

  try {
    const data = await apiRequest("/api/challenge/advance", {
      method: "POST",
      body: JSON.stringify({
        challengeId,
        stage,
        questionIndex
      })
    });

    if (data.completed) {
      clearInterval(polling);

      questionText.textContent =
        "چالش تموم شد! 🎉";

      answerOptions.innerHTML = "";

      submitAnswerButton.hidden = true;

      showMessage(
        roomMessage,
        "هر چهار مرحله رو با موفقیت پشت سر گذاشتید!",
        "#4caf83"
      );

      return;
    }

    if (data.waitingForOpponent) {
      submitAnswerButton.hidden = true;

      waitingSection.hidden = false;

      waitingSection.querySelector("h3").textContent =
        "تأییدت ثبت شد! 🔒";

      waitingSection.querySelector("p").textContent =
        "منتظریم بازیکن دوم هم ادامه رو تأیید کنه.";

      return;
    }

    if (data.advanced) {
      stage = data.stage;
      questionIndex = data.questionIndex;

      renderQuestion();
    }

  } catch (error) {
    submitAnswerButton.disabled = false;

    showMessage(roomMessage, error.message, "#ff4058");
  }
}

// بررسی دوره‌ای وضعیت اتاق
function startPolling() {
  if (polling) clearInterval(polling);

  polling = setInterval(() => {
    checkChallengeState();
  }, 2000);
}

// اتصال دکمه ثبت جواب
submitAnswerButton.addEventListener("click", () => {
  if (revealed) {
    confirmAnswers();
  } else {
    submitAnswer();
  }
});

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

// پاک‌سازی هنگام خروج از صفحه
window.addEventListener("beforeunload", () => {
  if (polling) clearInterval(polling);
});
