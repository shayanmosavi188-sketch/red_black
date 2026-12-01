import { getCurrentUser, apiFetch } from "./auth-client.js";

// عناصر صفحه
const loadingMessage = document.getElementById("loadingMessage");
const message = document.getElementById("message");
const profileContainer = document.getElementById("profileContainer");

const userName = document.getElementById("userName");
const userAge = document.getElementById("userAge");
const avatarLetter = document.getElementById("avatarLetter");

const similarityPercent = document.getElementById("similarityPercent");
const similarityBar = document.getElementById("similarityBar");
const commonCount = document.getElementById("commonCount");

const commonFeatures = document.getElementById("commonFeatures");
const differentFeatures = document.getElementById("differentFeatures");
const aiDescription = document.getElementById("aiDescription");

const rank = document.getElementById("rank");

const nextButton = document.getElementById("nextButton");
const chatButton = document.getElementById("chatButton");
const challengeButton = document.getElementById("challengeButton");
const backButton = document.getElementById("backButton");

// عناصر دعوت‌ها
const incomingChallengesSection = document.getElementById(
  "incomingChallengesSection"
);

const incomingChallengesMessage = document.getElementById(
  "incomingChallengesMessage"
);

const incomingChallengesList = document.getElementById(
  "incomingChallengesList"
);

let profiles = [];
let currentIndex = 0;
let currentUser = null;
let rankingWeights = {};
let maxPositiveScore = 0;
let actionInProgress = false;

const ALL_FEATURE_CODES = Array.from(
  { length: 54 },
  (_, index) => `T${String(index + 1).padStart(2, "0")}`
);

// خوندن امن جواب JSON
async function readJson(response) {
  try {
    return await response.json();
  } catch (error) {
    return null;
  }
}

// نمایش پیام دعوت‌ها
function showChallengeStatus(text, type = "") {
  if (!incomingChallengesMessage) return;

  incomingChallengesMessage.textContent = text;
  incomingChallengesMessage.className =
    `challenge-status-message ${type}`;
}

// استخراج ویژگی‌های معتبر پروفایل
function createFeatureMap(details = []) {
  const map = new Map();

  if (!Array.isArray(details)) return map;

  details.forEach(item => {
    if (
      !item ||
      item.category !== "type" ||
      typeof item.code !== "string" ||
      !ALL_FEATURE_CODES.includes(item.code)
    ) {
      return;
    }

    if (!map.has(item.code)) {
      map.set(item.code, {
        code: item.code,
        label: item.label || "ویژگی ثبت‌شده"
      });
    }
  });

  return map;
}

// استخراج ویژگی‌های مشترک
function getSharedFeatures(myDetails, otherDetails) {
  const mine = createFeatureMap(myDetails);
  const theirs = createFeatureMap(otherDetails);

  return [...mine.keys()].filter(code => theirs.has(code));
}

// محاسبه امتیاز وزنی
function calculateSimilarity(myDetails, otherDetails) {
  const mine = createFeatureMap(myDetails);
  const theirs = createFeatureMap(otherDetails);

  const common = [];
  const different = [];

  const sharedCodes = [...mine.keys()].filter(
    code => theirs.has(code)
  );

  let score = 0;

  sharedCodes.forEach(code => {
    const feature = mine.get(code);

    score += Number(rankingWeights[code] || 0);

    common.push({
      category: "ویژگی مشترک",
      label: feature?.label || code,
      code
    });
  });

  mine.forEach((item, code) => {
    if (!theirs.has(code)) {
      different.push({
        category: "ویژگی‌های تو",
        label: item.label
      });
    }
  });

  theirs.forEach((item, code) => {
    if (!mine.has(code)) {
      different.push({
        category: "ویژگی‌های کاربر",
        label: item.label
      });
    }
  });

  return {
    score,
    common,
    different,
    percentage: 0
  };
}

// محاسبه نوار امتیاز نسبی
function calculateDisplayPercentage(score) {
  if (maxPositiveScore <= 0) return 0;

  return Math.max(
    0,
    Math.min(100, Math.round((score / maxPositiveScore) * 100))
  );
}

// نمایش ویژگی‌ها
function renderFeatures(container, items, emptyText) {
  if (!container) return;

  container.replaceChildren();

  if (!items.length) {
    const empty = document.createElement("p");
    empty.className = "feature-item";
    empty.textContent = emptyText;
    container.appendChild(empty);
    return;
  }

  items.slice(0, 12).forEach(item => {
    const element = document.createElement("span");

    element.className = "feature-item";

    element.textContent = item.category
      ? `${item.category}: ${item.label}`
      : item;

    container.appendChild(element);
  });
}

// توضیح اختصاصی
function createDescription(user, result) {
  const name = user.firstName || "این کاربر";
  const count = result.common.length;

  if (result.score > 0 && count >= 8) {
    return `خب! 😎 تو و ${name} ویژگی‌های مشترک ارزشمندی دارید. امتیاز وزنی این پروفایل هم بالاست!`;
  }

  if (result.score > 0 && count >= 4) {
    return `${name} چند ویژگی مشترک با وزن مثبت با تو داره! 👀`;
  }

  if (result.score < 0) {
    return `بر اساس تجربه ثبت‌شده کاربران، ویژگی‌های مشترک این پروفایل فعلاً امتیاز منفی دارن.`;
  }

  if (count > 0) {
    return `تو و ${name} چند ویژگی مشترک دارید؛ اما وزن فعلی اون‌ها صفره. ✨`;
  }

  return `فعلاً ویژگی مشترکی پیدا نکردیم؛ شاید تفاوت سلیقه‌هاتون جالب باشه!`;
}

// نمایش کارت کاربر
function showProfile(index) {
  if (!profiles.length) return;

  currentIndex = index;

  const user = profiles[currentIndex];
  const result = user.similarity;

  profileContainer.hidden = false;

  userName.textContent =
    `${user.firstName || ""} ${user.lastName || ""}`.trim() || "کاربر";

  userAge.textContent =
    user.age ? `${user.age} ساله` : "";

  avatarLetter.textContent =
    user.firstName?.charAt(0) || "?";

  similarityPercent.textContent =
    `${result.score} امتیاز`;

  similarityBar.style.width =
    `${calculateDisplayPercentage(result.score)}%`;

  commonCount.textContent =
    `${result.common.length} ویژگی مشترک پیدا کردیم! 🎉`;

  rank.textContent =
    `پروفایل ${currentIndex + 1} از ${profiles.length}`;

  renderFeatures(
    commonFeatures,
    result.common,
    "فعلاً ویژگی مشترکی ثبت نشده!"
  );

  renderFeatures(
    differentFeatures,
    result.different,
    "ویژگی متفاوتی ثبت نشده!"
  );

  aiDescription.textContent =
    createDescription(user, result);

  nextButton.textContent =
    currentIndex === profiles.length - 1
      ? "از اول ببینیم؟ 🔄"
      : "نفر بعدی رو ببینم 😎";
}

// دریافت جدول وزن‌ها
async function loadRankingWeights() {
  const response = await apiFetch("/api/matching/ranking");
  const result = await readJson(response);

  if (!response.ok || !result?.success) {
    throw new Error(
      `${result?.message || "دریافت جدول رتبه‌بندی ناموفق بود."} [ranking ${response.status}]`
    );
  }

  const weights = result.weights || {};

  rankingWeights = {};

  ALL_FEATURE_CODES.forEach(code => {
    const value = Number(weights[code] || 0);

    rankingWeights[code] = Number.isFinite(value)
      ? value
      : 0;
  });
}

// دریافت کاربران
async function loadProfiles() {
  try {
    loadingMessage.textContent =
      "داریم آدم‌های هم‌سلیقه رو پیدا می‌کنیم... 🔍";

    // دریافت جدول رتبه‌بندی و کاربران
    const [usersResponse] = await Promise.all([
      apiFetch("/api/users"),
      loadRankingWeights()
    ]);

    const result = await readJson(usersResponse);

    if (!usersResponse.ok || !result?.success) {
      throw new Error(
        `${result?.message || "دریافت اطلاعات ناموفق بود."} [users ${usersResponse.status}]`
      );
    }

    const myDetails = Array.isArray(result.myProfileDetails)
      ? result.myProfileDetails
      : [];

    const myFeatures = createFeatureMap(myDetails);

    if (!myFeatures.size) {
      loadingMessage.textContent = "";

      message.textContent =
        "اول پروفایل شخصی خودت رو کامل کن تا بتونیم افراد هم‌سلیقه رو پیدا کنیم! 👀";

      profileContainer.hidden = true;
      return;
    }

    profiles = (result.users || [])
      .filter(person => {
        const details = createFeatureMap(person.profileDetails);
        return details.size > 0;
      })
      .map(person => ({
        ...person,
        similarity: calculateSimilarity(
          myDetails,
          person.profileDetails
        )
      }));

    // مرتب‌سازی بر اساس مجموع وزن ویژگی‌های مشترک
    profiles.sort((a, b) =>
      b.similarity.score - a.similarity.score
    );

    maxPositiveScore = Math.max(
      0,
      ...profiles.map(person => person.similarity.score)
    );

    loadingMessage.textContent = "";

    if (!profiles.length) {
      profileContainer.hidden = true;

      message.textContent =
        "هنوز کسی پروفایل شخصی کامل نکرده! بعداً دوباره سر بزن. 👀";

      nextButton.disabled = true;
      chatButton.disabled = true;
      challengeButton.disabled = true;

      return;
    }

    nextButton.disabled = false;
    chatButton.disabled = false;
    challengeButton.disabled = false;

    message.textContent = "";

    showProfile(0);

  } catch (error) {
    loadingMessage.textContent = "";

    message.textContent =
      error.message || "یه مشکلی پیش اومده! 😅";

    message.className = "message error";
  }
}

// ثبت رویداد قبول یا رد پروفایل
async function submitMatchingEvent(targetId, decision) {
  if (!currentUser) {
    throw new Error("ابتدا وارد حساب کاربری شو.");
  }

  if (!targetId) {
    throw new Error("شناسه کاربر پیدا نشد.");
  }

  const response = await apiFetch("/api/matching/event", {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      targetId,
      decision
    })
  });

  const result = await readJson(response);

  if (!response.ok || !result?.success) {
    throw new Error(
      result?.message || "ثبت رویداد ناموفق بود."
    );
  }

  return result;
}

// مدیریت وضعیت دکمه‌ها
function setActionButtonsDisabled(disabled) {
  nextButton.disabled = disabled;
  chatButton.disabled = disabled;
  challengeButton.disabled = disabled;
}

// نمایش خطای عملیات
function showActionError(error) {
  console.error("Matching action error:", error);

  message.textContent =
    error.message || "ثبت عملیات با مشکل مواجه شد.";

  message.className = "message error";
}

// نفر بعدی
async function handleNextProfile() {
  if (!profiles.length || actionInProgress) return;

  const selectedUser = profiles[currentIndex];
  const targetId = selectedUser.id;

  actionInProgress = true;
  setActionButtonsDisabled(true);

  try {
    // رد پروفایل
    await submitMatchingEvent(targetId, "reject");

    const nextIndex =
      currentIndex >= profiles.length - 1
        ? 0
        : currentIndex + 1;

    message.textContent = "";
    showProfile(nextIndex);

  } catch (error) {
    showActionError(error);

  } finally {
    actionInProgress = false;
    setActionButtonsDisabled(false);
  }
}

// شروع گفتگو
async function handleChat() {
  if (!profiles.length || actionInProgress) return;

  const selectedUser = profiles[currentIndex];

  actionInProgress = true;
  setActionButtonsDisabled(true);

  try {
    // انتخاب مثبت پروفایل
    await submitMatchingEvent(selectedUser.id, "accept");

    sessionStorage.setItem(
      "selectedUser",
      JSON.stringify(selectedUser)
    );

    window.location.href = "chat.html";

  } catch (error) {
    showActionError(error);

  } finally {
    actionInProgress = false;
    setActionButtonsDisabled(false);
  }
}

// دعوت به چالش
async function handleChallenge() {
  if (!profiles.length || actionInProgress) return;

  const selectedUser = profiles[currentIndex];

  const opponentUid = selectedUser.id;

  if (!opponentUid) {
    message.textContent =
      "شناسه این کاربر پیدا نشد! دوباره صفحه رو بارگذاری کن.";

    return;
  }

  actionInProgress = true;
  setActionButtonsDisabled(true);

  try {
    // انتخاب مثبت پروفایل
    await submitMatchingEvent(opponentUid, "accept");

    sessionStorage.setItem(
      "challengeOpponent",
      JSON.stringify({
        uid: opponentUid,
        firstName: selectedUser.firstName || "",
        lastName: selectedUser.lastName || "",
        age: selectedUser.age || null
      })
    );

    window.location.href = "challenge.html";

  } catch (error) {
    showActionError(error);

  } finally {
    actionInProgress = false;
    setActionButtonsDisabled(false);
  }
}

// ساخت کارت دعوت
function createInvitationCard(invitation) {
  const card = document.createElement("div");
  card.className = "challenge-invitation-card";

  const info = document.createElement("div");
  info.className = "challenge-invitation-info";

  const details = document.createElement("div");

  const name = document.createElement("strong");
  name.textContent =
    `${invitation.firstName || ""} ${invitation.lastName || ""}`.trim()
    || "یک کاربر";

  const description = document.createElement("p");
  description.textContent =
    "تو رو به یک چالش دونفره دعوت کرده! قبول می‌کنی؟";

  details.append(name, description);
  info.appendChild(details);

  const actions = document.createElement("div");
  actions.className = "challenge-invitation-actions";

  const acceptButton = document.createElement("button");
  acceptButton.className = "accept-challenge-button";
  acceptButton.textContent = "قبول می‌کنم 😈";

  const rejectButton = document.createElement("button");
  rejectButton.className = "reject-challenge-button";
  rejectButton.textContent = "نه، فعلاً";

  acceptButton.addEventListener("click", () => {
    respondToChallenge(
      invitation.challengeId,
      "accept",
      acceptButton,
      rejectButton
    );
  });

  rejectButton.addEventListener("click", () => {
    respondToChallenge(
      invitation.challengeId,
      "reject",
      acceptButton,
      rejectButton
    );
  });

  actions.append(acceptButton, rejectButton);
  card.append(info, actions);

  return card;
}

// دریافت دعوت‌های دریافتی
async function loadIncomingChallenges() {
  if (!currentUser || !incomingChallengesSection) return;

  incomingChallengesSection.hidden = false;
  incomingChallengesList.replaceChildren();

  try {
    const response = await apiFetch("/api/challenge/incoming");
    const result = await readJson(response);

    if (!response.ok || !result?.success) {
      throw new Error(
        result?.message || "دریافت دعوت‌ها ناموفق بود."
      );
    }

    const invitations = result.invitations || [];

    if (!invitations.length) {
      showChallengeStatus(
        "فعلاً دعوت جدیدی نداری. هر وقت کسی دعوتت کنه اینجا می‌بینیش! 👀"
      );
      return;
    }

    showChallengeStatus(
      `${invitations.length} دعوت منتظر پاسخ توئه! 🔥`,
      "success"
    );

    invitations.forEach(invitation => {
      incomingChallengesList.appendChild(
        createInvitationCard(invitation)
      );
    });

  } catch (error) {
    console.error("Incoming challenges error:", error);

    showChallengeStatus(
      error.message || "دریافت دعوت‌ها با مشکل مواجه شد.",
      "error"
    );
  }
}

// قبول یا رد دعوت
async function respondToChallenge(
  challengeId,
  action,
  acceptButton,
  rejectButton
) {
  try {
    acceptButton.disabled = true;
    rejectButton.disabled = true;

    showChallengeStatus(
      action === "accept"
        ? "داریم دعوت رو قبول می‌کنیم..."
        : "در حال رد دعوت..."
    );

    const response = await apiFetch("/api/challenge/respond", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        challengeId,
        action
      })
    });

    const result = await readJson(response);

    if (!response.ok || !result?.success) {
      throw new Error(
        result?.message || "ثبت پاسخ ناموفق بود."
      );
    }

    if (action === "accept") {
      sessionStorage.setItem(
        "acceptedChallenge",
        JSON.stringify({
          challengeId,
          status: "accepted"
        })
      );

      window.location.href = "challenge-room.html";
      return;
    }

    showChallengeStatus(
      "دعوت رد شد. تصمیم خودته! 👍",
      "success"
    );

    await loadIncomingChallenges();

  } catch (error) {
    console.error("Respond challenge error:", error);

    showChallengeStatus(
      error.message || "ثبت پاسخ با مشکل مواجه شد.",
      "error"
    );

    acceptButton.disabled = false;
    rejectButton.disabled = false;
  }
}

// اتصال دکمه‌ها
nextButton.addEventListener("click", handleNextProfile);
chatButton.addEventListener("click", handleChat);
challengeButton.addEventListener("click", handleChallenge);

// بازگشت
backButton.addEventListener("click", () => {
  window.location.href = "users.html";
});

// شروع صفحه: بررسی ورود با کوکی نشست (بدون فایربیس سمت مرورگر)
async function initializePage() {
  try {
    currentUser = await getCurrentUser();
  } catch (error) {
    // مشکل شبکه یا سرور؛ کاربر رو به‌اشتباه به ثبت‌نام نمی‌فرستیم
    loadingMessage.textContent = "";

    message.textContent =
      error.message || "خطا در اتصال به سرور.";

    message.className = "message error";

    return;
  }

  if (!currentUser) {
    sessionStorage.setItem(
      "redBlackRegistrationReturn",
      "type-users.html"
    );

    window.location.href = "index.html";
    return;
  }

  loadProfiles();
  loadIncomingChallenges();
}

initializePage();
