import { getCurrentUser, apiFetch } from "./auth-client.js";

// عناصر صفحه
const loadingMessage = document.getElementById("loadingMessage");
const errorMessage = document.getElementById("errorMessage");
const errorText = document.getElementById("errorText");
const resultContent = document.getElementById("resultContent");

const myAvatar = document.getElementById("myAvatar");
const myName = document.getElementById("myName");
const myStatus = document.getElementById("myStatus");

const opponentAvatar = document.getElementById("opponentAvatar");
const opponentName = document.getElementById("opponentName");
const opponentStatus = document.getElementById("opponentStatus");

const stagesContainer = document.getElementById("stagesContainer");

// وضعیت
let challengeId = null;
let popupTimeout = null;

// ساخت پاپ‌آپ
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

// نمایش پاپ‌آپ
function showResultPopup(emoji, title, message) {
  const emojiElement = popupOverlay.querySelector(".quiz-popup-emoji");
  const titleElement = popupOverlay.querySelector(".quiz-popup-title");
  const messageElement = popupOverlay.querySelector(".quiz-popup-message");

  emojiElement.textContent = emoji;
  titleElement.textContent = title;
  messageElement.textContent = message;

  clearTimeout(popupTimeout);

  popupOverlay.classList.add("show");
  popupOverlay.setAttribute("aria-hidden", "false");

  popupTimeout = setTimeout(() => {
    popupOverlay.classList.remove("show");
    popupOverlay.setAttribute("aria-hidden", "true");
  }, 2500);
}

// پیام متناسب با وضعیت دو بازیکن
function getResultReaction(me, opponent) {
  if (me.completed && opponent.completed) {
    return {
      emoji: "🏆",
      title: "هر دو تا آخرش رفتید!",
      message: "حالا وقتشه جواب‌هاتون رو کنار هم بررسی کنید."
    };
  }

  if (me.stopped && opponent.stopped) {
    return {
      emoji: "🤝",
      title: "هر دو تصمیم گرفتید!",
      message: "تصمیم و مرزهای هر دو نفر قابل احترامه."
    };
  }

  if (me.completed || opponent.completed) {
    return {
      emoji: "🔍",
      title: "مسیر متفاوت بود!",
      message: "ببینید هر کدوم در کدوم مرحله تصمیم گرفتید."
    };
  }

  return {
    emoji: "📊",
    title: "نتیجه آماده‌ست!",
    message: "پاسخ‌ها رو کنار هم بررسی کنید و تفاوت دیدگاه‌هاتون رو بشناسید."
  };
}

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

const decisionQuestion =
  "حالا که این مرحله رو پشت سر گذاشتی، دوست داری مرحله بعدی شناخت رو با این شخص ادامه بدی؟";

// درخواست API (احراز هویت با کوکی نشست)
async function apiRequest(url) {
  const response = await apiFetch(url, {
    method: "GET",
    headers: {
      "Content-Type": "application/json"
    }
  });

  let data = null;

  try {
    data = await response.json();
  } catch (error) {
    // سرور جواب JSON نداده
  }

  if (!response.ok || !data) {
    throw new Error(
      data?.message || "دریافت نتیجه چالش با خطا مواجه شد."
    );
  }

  return data;
}

// نمایش خطا
function showError(message) {
  loadingMessage.classList.add("hidden");
  resultContent.classList.add("hidden");
  errorMessage.classList.remove("hidden");

  errorText.textContent = message;
}

// وضعیت پایان بازیکن
function getPlayerStatus(player) {
  if (player.completed === true) {
    return "تمام مراحل را کامل کرد";
  }

  if (player.stopped === true) {
    const stage = Number(player.stoppedAtStage);

    if (stage >= 1 && stage <= 4) {
      return `در مرحله ${stage} متوقف شد`;
    }

    return "مسیرش را متوقف کرد";
  }

  return "وضعیت نامشخص";
}

// ساخت کارت اطلاعات بازیکنان
function renderPlayers(me, opponent) {
  myName.textContent = me.name || "تو";
  myAvatar.textContent =
    (me.name || "؟").trim().charAt(0) || "؟";
  myStatus.textContent = getPlayerStatus(me);

  opponentName.textContent =
    opponent.name || "بازیکن دوم";

  opponentAvatar.textContent =
    (opponent.name || "؟").trim().charAt(0) || "؟";

  opponentStatus.textContent = getPlayerStatus(opponent);
}

// ساخت کارت پاسخ یک بازیکن
function createAnswerCard(label, answer) {
  const card = document.createElement("div");
  card.className = "answer-card";

  const title = document.createElement("div");
  title.className = "answer-label";
  title.textContent = label;

  const text = document.createElement("div");
  text.className = "answer-text";
  text.textContent =
    typeof answer === "string" && answer.trim()
      ? answer
      : "پاسخی ثبت نشده است.";

  card.append(title, text);

  return card;
}

// ساخت یک سؤال و پاسخ‌های دو نفر
function createQuestionItem({
  question,
  questionNumber,
  me,
  opponent,
  decision = false
}) {
  const item = document.createElement("article");

  item.className = decision
    ? "question-item decision-item"
    : "question-item";

  const number = document.createElement("div");
  number.className = "question-number";
  number.textContent = decision
    ? "تصمیم پایان مرحله"
    : `سؤال ${questionNumber}`;

  const title = document.createElement("h4");
  title.className = "question-title";
  title.textContent = question;

  const answersGrid = document.createElement("div");
  answersGrid.className = "answers-grid";

  const meAnswer =
    me.answers?.[String(questionNumber)]?.answer;

  const opponentAnswer =
    opponent.answers?.[String(questionNumber)]?.answer;

  answersGrid.append(
    createAnswerCard("پاسخ تو", meAnswer),
    createAnswerCard("پاسخ نفر مقابل", opponentAnswer)
  );

  item.append(number, title, answersGrid);

  return item;
}

// نمایش تمام مراحل
function renderStages(me, opponent) {
  stagesContainer.innerHTML = "";

  stages.forEach((stageData, stageIndex) => {
    const stageCard = document.createElement("section");
    stageCard.className = "stage-card";

    const header = document.createElement("header");
    header.className = "stage-header";

    const heading = document.createElement("h3");
    heading.textContent =
      `مرحله ${stageIndex + 1}: ${stageData.title}`;

    const description = document.createElement("p");
    description.textContent =
      "پاسخ‌های ثبت‌شده هر دو نفر";

    header.append(heading, description);
    stageCard.appendChild(header);

    // چهار سؤال معمولی
    stageData.questions.forEach((question, questionIndex) => {
      const questionNumber =
        stageIndex * 5 + questionIndex;

      stageCard.appendChild(
        createQuestionItem({
          question,
          questionNumber,
          me,
          opponent,
          decision: false
        })
      );
    });

    // سؤال تصمیم‌گیری
    const decisionNumber = stageIndex * 5 + 4;

    stageCard.appendChild(
      createQuestionItem({
        question: decisionQuestion,
        questionNumber: decisionNumber,
        me,
        opponent,
        decision: true
      })
    );

    stagesContainer.appendChild(stageCard);
  });
}

// دریافت و نمایش نتیجه
async function loadResult() {
  try {
    const data = await apiRequest(
      `/api/challenge/result?challengeId=${encodeURIComponent(challengeId)}`
    );

    if (!data.success || !data.resultAvailable) {
      throw new Error("نتیجه چالش هنوز آماده نیست.");
    }

    const players = data.players || {};

    const player1 = players.player1;
    const player2 = players.player2;

    if (!player1 || !player2) {
      throw new Error("اطلاعات بازیکنان کامل نیست.");
    }

    const me =
      data.myPlayer === "player1" ? player1 : player2;

    const opponent =
      data.myPlayer === "player1" ? player2 : player1;

    renderPlayers(me, opponent);
    renderStages(me, opponent);

    loadingMessage.classList.add("hidden");
    errorMessage.classList.add("hidden");
    resultContent.classList.remove("hidden");

    // نمایش پیام واکنشی نتیجه
    const reaction = getResultReaction(me, opponent);

    setTimeout(() => {
      showResultPopup(
        reaction.emoji,
        reaction.title,
        reaction.message
      );
    }, 400);

  } catch (error) {
    showError(error.message);
    console.error("Load challenge result:", error);
  }
}

// =====================================
// نتیجه‌ی نهایی: شباهت، تفاوت، درصد موفقیت و دکمه‌ی گفتگو
// =====================================

const compatSection = document.getElementById("compatSection");
const compatPercent = document.getElementById("compatPercent");
const compatSummary = document.getElementById("compatSummary");
const compatSimilar = document.getElementById("compatSimilar");
const compatDifferent = document.getElementById("compatDifferent");
const compatChatButton = document.getElementById("compatChatButton");
const compatStopFill = document.getElementById("compatStopFill");
const compatStopEmpty = document.getElementById("compatStopEmpty");

const fa = value => Number(value).toLocaleString("fa-IR");

let compatOpponent = null;
let compatFrame = null;

function setCompatHeart(percent) {
  const clamped = Math.min(100, Math.max(0, percent));

  compatStopFill.setAttribute("offset", String(clamped / 100));
  compatStopEmpty.setAttribute("offset", String(clamped / 100));

  compatPercent.textContent = `${fa(Math.round(clamped))}٪`;
}

function animateCompatHeart(target) {
  cancelAnimationFrame(compatFrame);

  const reduceMotion =
    window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (reduceMotion) {
    setCompatHeart(target);
    return;
  }

  const start = performance.now();

  const tick = now => {
    const progress = Math.min(1, (now - start) / 900);

    setCompatHeart(target * (1 - Math.pow(1 - progress, 3)));

    if (progress < 1) compatFrame = requestAnimationFrame(tick);
  };

  compatFrame = requestAnimationFrame(tick);
}

function questionText(number) {
  const stage = stages[Math.floor(number / 5)];

  return stage?.questions?.[number % 5] || "";
}

function fillCompatList(list, items, build, emptyText) {
  list.replaceChildren();

  if (!items.length) {
    const empty = document.createElement("li");
    empty.className = "empty";
    empty.textContent = emptyText;
    list.appendChild(empty);
    return;
  }

  items.forEach(item => list.appendChild(build(item)));
}

function compatItem(title, lines) {
  const element = document.createElement("li");

  const strong = document.createElement("strong");
  strong.textContent = title;

  element.appendChild(strong);

  lines.forEach(line => {
    const row = document.createElement("div");
    row.textContent = line;
    element.appendChild(row);
  });

  return element;
}

function summarize(data) {
  const name = data.opponent.firstName || "طرف مقابل";

  if (data.comparable === 0) {
    return `برای مقایسه‌ی جواب‌ها اطلاعات کافی نبود؛ این درصد فقط از تمایل مشترک شما به ادامه‌ی مرحله‌ها اومده.`;
  }

  return `تو و ${name} توی ${fa(data.similar.length)} سؤال از ${fa(data.comparable)} سؤال جواب یکسان دادید و ${fa(data.continuedTogether)} از ${fa(data.totalStages)} مرحله رو با هم ادامه دادید.`;
}

async function loadCompat() {
  try {
    const data = await apiRequest(
      `/api/challenge/summary?challengeId=${encodeURIComponent(challengeId)}`
    );

    if (!data.success) return;

    compatOpponent = data.opponent;

    compatSummary.textContent = summarize(data);

    fillCompatList(
      compatSimilar,
      data.similar,
      item =>
        compatItem(questionText(item.question), [`هر دو: ${item.answer}`]),
      "هنوز سؤالی نبود که جواب یکسان داده باشید."
    );

    fillCompatList(
      compatDifferent,
      data.different,
      item =>
        compatItem(questionText(item.question), [
          `تو: ${item.mine}`,
          `${data.opponent.firstName || "طرف مقابل"}: ${item.theirs}`
        ]),
      "تفاوت مهمی بین جواب‌هاتون پیدا نشد! 😍"
    );

    compatSection.hidden = false;

    animateCompatHeart(data.percent);
  } catch (error) {
    // نتیجه‌ی نهایی اختیاریه؛ اگه نیومد بقیه‌ی صفحه سالم می‌مونه
    console.warn("Compat summary error:", error);
  }
}

compatChatButton.addEventListener("click", () => {
  if (!compatOpponent?.id) return;

  try {
    sessionStorage.setItem(
      "selectedUser",
      JSON.stringify({
        id: compatOpponent.id,
        firstName: compatOpponent.firstName || "",
        lastName: compatOpponent.lastName || ""
      })
    );
  } catch (error) {
    console.warn(error);
  }

  window.location.href = "./chat.html";
});

// شروع صفحه
async function initializeResult() {
  const params = new URLSearchParams(window.location.search);
  challengeId = params.get("challengeId");

  if (!challengeId) {
    showError("شناسه چالش پیدا نشد.");
    return;
  }

  let user = null;

  try {
    user = await getCurrentUser();
  } catch (error) {
    // مشکل شبکه یا سرور؛ کاربر رو به‌اشتباه به صفحه‌ی ورود نمی‌فرستیم
    showError(error.message || "خطا در اتصال به سرور.");
    return;
  }

  if (!user) {
    window.location.href = "./login.html";
    return;
  }

  await loadResult();
  loadCompat();
}

initializeResult();

// پاک‌سازی تایمر هنگام خروج
window.addEventListener("beforeunload", () => {
  clearTimeout(popupTimeout);
});
