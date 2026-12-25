import { getCurrentUser, apiFetch } from "./auth-client.js";
import { startNotifications } from "./notify.js";
// عناصر صفحه
const loadingMessage = document.getElementById("loadingMessage");
const message = document.getElementById("message");
const profileContainer = document.getElementById("profileContainer");

const userName = document.getElementById("userName");
const userAge = document.getElementById("userAge");
const userBio = document.getElementById("userBio");

const similarityPercent = document.getElementById("similarityPercent");
const heartStopFill = document.getElementById("heartStopFill");
const heartStopEmpty = document.getElementById("heartStopEmpty");

const typeFeatures = document.getElementById("typeFeatures");
const redFlagFeatures = document.getElementById("redFlagFeatures");
const moreTypesBtn = document.getElementById("moreTypesBtn");
const moreFlagsBtn = document.getElementById("moreFlagsBtn");

const rank = document.getElementById("rank");

const nextButton = document.getElementById("nextButton");
const chatButton = document.getElementById("chatButton");
const challengeButton = document.getElementById("challengeButton");
const backButton = document.getElementById("backButton");

// دعوت دوست به بازی
const inviteFriendButton = document.getElementById("inviteFriendButton");
const inviteBox = document.getElementById("inviteBox");
const inviteLink = document.getElementById("inviteLink");
const copyInviteButton = document.getElementById("copyInviteButton");
const shareInviteButton = document.getElementById("shareInviteButton");
const inviteStatus = document.getElementById("inviteStatus");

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

// اعداد فارسی
const fa = value => Number(value).toLocaleString("fa-IR");

// محاسبه شباهت: امتیاز وزنی (برای مرتب‌سازی) و درصد شباهت (برای قلب)
function calculateSimilarity(myDetails, otherDetails) {
  const mine = createFeatureMap(myDetails);
  const theirs = createFeatureMap(otherDetails);

  const sharedCodes = new Set(
    [...mine.keys()].filter(code => theirs.has(code))
  );

  let score = 0;

  sharedCodes.forEach(code => {
    score += Number(rankingWeights[code] || 0);
  });

  // درصد شباهت = ویژگی‌های مشترک نسبت به کل ویژگی‌های دو نفر
  const union = mine.size + theirs.size - sharedCodes.size;

  const percent = union > 0
    ? Math.round((sharedCodes.size / union) * 100)
    : 0;

  return {
    score,
    sharedCodes,
    percent
  };
}

// =====================================
// متن کوتاه درباره‌ی کاربر
// =====================================

const PERSONALITY_PHRASES = {
  funny: "خیلی شوخ‌طبع و اهل خنده‌ست 😂",
  calm: "آروم و خونسرده 🌿",
  social: "اجتماعی و خوش‌صحبته 🗣️",
  shy: "یه کم خجالتی و کم‌حرفه 🙈",
  independent: "مستقل و خودساخته‌ست 💪",
  creative: "خلاق و پر از ایده‌ست 💡",
  leader: "معمولاً لیدر جمعه 😎",
  listener: "شنونده‌ی خوبیه 👂",
  joker: "مسئول خنده‌ی جمعه 😂",
  observer: "اول همه‌چی رو زیر نظر می‌گیره 👀",
  talkative: "با همه گرم می‌گیره 💬",
  quiet: "آروم و کم‌سروصداست 🌙",
  planner: "اهل برنامه‌ریزیه 📅",
  adventurous: "ماجراجو و کنجکاوه ✈️",
  logical: "منطقی فکر می‌کنه 🧠",
  emotional: "احساساتی و دل‌نازکه ❤️",
  solution: "همیشه دنبال راه‌حله 🔍",
  patient: "صبور و آرومه 🌱",
  talk: "اهل مشورت و گفتگوئه 💬",
  ambitious: "هدفمند و بلندپروازه 🚀",
  sensitive: "حساس و همدله 💗",
  organized: "منظم و برنامه‌ریزه 📅",
  spontaneous: "اهل اتفاق‌های یهوییه 🎉",
  perfectionist: "دقیق و کمال‌گراست ✨",
  disciplined: "منظم و باانضباطه 📅",
  consult: "اهل مشورته 💬",
  persistent: "تا آخرش پای کاره 💪"
};

function getWho(user) {
  if (user.gender === "male") return "پسره";
  if (user.gender === "female") return "دختره";

  return "این کاربر";
}

function buildBio(user) {
  const who = getWho(user);
  const traits = Array.isArray(user.profileTraits) ? user.profileTraits : [];

  const personality = traits.find(
    item =>
      item.category === "personality" &&
      Object.prototype.hasOwnProperty.call(PERSONALITY_PHRASES, item.optionId)
  );

  const interest = traits.find(
    item => item.category === "interests" && item.label
  );

  const parts = [];

  if (personality) {
    parts.push(`${who} ${PERSONALITY_PHRASES[personality.optionId]}`);
  } else if (user.myProfile?.personality?.[0]) {
    parts.push(`${who}: ${user.myProfile.personality[0]}`);
  }

  if (interest) {
    parts.push(`علاقه‌ش: ${interest.label}`);
  }

  return parts.length
    ? parts.join(" • ")
    : `${who} هنوز پروفایلش رو کامل نکرده 🤫`;
}

// =====================================
// ویژگی‌ها و رد فلگ
// =====================================

const TYPE_LIMIT = 3;
const FLAG_LIMIT = 1;

let typesExpanded = false;
let flagsExpanded = false;
let currentLists = { types: [], flags: [] };

function getFeatureLists(user, sharedCodes) {
  const details = Array.isArray(user.profileDetails)
    ? user.profileDetails
    : [];

  const valid = details.filter(
    item => item && typeof item.label === "string" && item.label
  );

  // ویژگی‌های مشترک با خودت اول نشون داده می‌شن
  const types = valid
    .filter(item => item.category === "type")
    .map(item => ({
      label: item.label,
      shared: sharedCodes.has(item.code)
    }))
    .sort((a, b) => Number(b.shared) - Number(a.shared));

  const flags = valid
    .filter(item => item.category === "redFlag")
    .map(item => ({ label: item.label, shared: false }));

  return { types, flags };
}

function renderChips(container, items, limit, expanded, extraClass, emptyText) {
  container.replaceChildren();

  if (!items.length) {
    const empty = document.createElement("p");
    empty.className = "feature-empty";
    empty.textContent = emptyText;
    container.appendChild(empty);
    return;
  }

  const visible = expanded ? items : items.slice(0, limit);

  visible.forEach(item => {
    const element = document.createElement("span");

    element.className = "feature-item";

    if (item.shared) element.classList.add("shared");
    if (extraClass) element.classList.add(extraClass);

    element.textContent = item.label;

    container.appendChild(element);
  });
}

function updateMoreButton(button, total, limit, expanded) {
  if (total <= limit) {
    button.hidden = true;
    return;
  }

  button.hidden = false;

  button.textContent = expanded
    ? "کمتر"
    : `بیشتر (${fa(total - limit)}+)`;
}

function renderFeatureGroups() {
  renderChips(
    typeFeatures,
    currentLists.types,
    TYPE_LIMIT,
    typesExpanded,
    "",
    "تایپی ثبت نکرده."
  );

  renderChips(
    redFlagFeatures,
    currentLists.flags,
    FLAG_LIMIT,
    flagsExpanded,
    "flag",
    "رد فلگی ثبت نکرده."
  );

  updateMoreButton(
    moreTypesBtn,
    currentLists.types.length,
    TYPE_LIMIT,
    typesExpanded
  );

  updateMoreButton(
    moreFlagsBtn,
    currentLists.flags.length,
    FLAG_LIMIT,
    flagsExpanded
  );
}

moreTypesBtn.addEventListener("click", () => {
  typesExpanded = !typesExpanded;
  renderFeatureGroups();
});

moreFlagsBtn.addEventListener("click", () => {
  flagsExpanded = !flagsExpanded;
  renderFeatureGroups();
});

// =====================================
// قلب درصد شباهت
// =====================================

let heartFrame = null;

function setHeart(percent) {
  const clamped = Math.min(100, Math.max(0, percent));
  const offset = String(clamped / 100);

  heartStopFill.setAttribute("offset", offset);
  heartStopEmpty.setAttribute("offset", offset);

  similarityPercent.textContent = `${fa(Math.round(clamped))}٪`;
}

function animateHeart(target) {
  cancelAnimationFrame(heartFrame);

  const reduceMotion =
    window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (reduceMotion) {
    setHeart(target);
    return;
  }

  const startTime = performance.now();
  const duration = 700;

  const tick = now => {
    const progress = Math.min(1, (now - startTime) / duration);
    const eased = 1 - Math.pow(1 - progress, 3);

    setHeart(target * eased);

    if (progress < 1) {
      heartFrame = requestAnimationFrame(tick);
    }
  };

  heartFrame = requestAnimationFrame(tick);
}

// =====================================
// نمایش کارت کاربر
// =====================================

function showProfile(index) {
  if (!profiles.length) return;

  currentIndex = index;

  const user = profiles[currentIndex];
  const result = user.similarity;

  profileContainer.hidden = false;

  userName.textContent =
    `${user.firstName || ""} ${user.lastName || ""}`.trim() || "کاربر";

  userAge.textContent = [
    user.age ? `${fa(user.age)} ساله` : "",
    user.userId ? `@${user.userId}` : ""
  ]
    .filter(Boolean)
    .join(" · ");

  userBio.textContent = buildBio(user);

  rank.textContent =
    `پروفایل ${fa(currentIndex + 1)} از ${fa(profiles.length)}`;

  currentLists = getFeatureLists(user, result.sharedCodes);
  typesExpanded = false;
  flagsExpanded = false;

  renderFeatureGroups();
  animateHeart(result.percent);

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
      (b.similarity.score - a.similarity.score) ||
      (b.similarity.percent - a.similarity.percent)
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

// =====================================
// دعوت دوست به بازی (لینک قابل کپی)
// =====================================

function buildInviteLink() {
  const base = `${window.location.origin}/invite.html`;
  const ref = currentUser?.userId;

  return ref ? `${base}?ref=${encodeURIComponent(ref)}` : base;
}

function showInviteStatus(text) {
  inviteStatus.textContent = text;
}

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch (error) {
    // مرورگرهای قدیمی‌تر
    try {
      inviteLink.focus();
      inviteLink.select();
      inviteLink.setSelectionRange(0, text.length);

      return document.execCommand("copy");
    } catch (fallbackError) {
      return false;
    }
  }
}

inviteFriendButton.addEventListener("click", () => {
  window.location.href = "invite-create.html";
  return;

  const willOpen = inviteBox.hidden;

  inviteBox.hidden = !willOpen;

  if (!willOpen) return;

  inviteLink.value = buildInviteLink();
  showInviteStatus("");

  shareInviteButton.hidden = typeof navigator.share !== "function";
});

copyInviteButton.addEventListener("click", async () => {
  const copied = await copyText(inviteLink.value);

  showInviteStatus(
    copied
      ? "لینک کپی شد ✓"
      : "کپی خودکار انجام نشد؛ لینک رو نگه دار و دستی کپی کن."
  );
});

shareInviteButton.addEventListener("click", async () => {
  try {
    await navigator.share({
      title: "Red Black",
      text: "یه بازی ۱۰ سؤالی؛ ببینیم چقدر شبیه همیم 😏",
      url: inviteLink.value
    });
  } catch (error) {
    // کاربر ارسال رو لغو کرده؛ کاری لازم نیست
  }
});

// کلیک روی خود لینک همه‌ی متن رو انتخاب می‌کنه
inviteLink.addEventListener("focus", () => inviteLink.select());

// دکمه‌های «بیشتر»: توضیح هر دکمه باز و بسته می‌شه
document.querySelectorAll("[data-info-target]").forEach(button => {
  button.addEventListener("click", () => {
    const target = document.getElementById(button.dataset.infoTarget);

    if (!target) return;

    const willOpen = target.hidden;

    target.hidden = !willOpen;

    button.textContent = willOpen ? "بستن" : "بیشتر";
    button.setAttribute("aria-expanded", String(willOpen));
  });
});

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
  startNotifications();
}

initializePage();
