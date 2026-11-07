import { auth } from "./firebase.js";
import { onAuthStateChanged } from "firebase/auth";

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
const backButton = document.getElementById("backButton");

// وضعیت برنامه
let profiles = [];
let currentIndex = 0;
let currentUser = null;


// دسته‌بندی ویژگی‌ها
const categories = [
  {
    key: "personality",
    title: "شخصیت"
  },
  {
    key: "style",
    title: "استایل"
  },
  {
    key: "interests",
    title: "علایق"
  }
];


// مقایسه دو آرایه
function compareArrays(myItems, otherItems) {
  const mine = new Set(myItems || []);
  const theirs = new Set(otherItems || []);

  const common = [...mine].filter(item => theirs.has(item));

  const different = [
    ...[...mine].filter(item => !theirs.has(item)),
    ...[...theirs].filter(item => !mine.has(item))
  ];

  return { common, different };
}


// محاسبه شباهت کلی
function calculateSimilarity(myProfile, otherProfile) {
  let total = 0;
  let matched = 0;

  const common = [];
  const different = [];

  categories.forEach(category => {
    const mine = myProfile?.[category.key] || [];
    const theirs = otherProfile?.[category.key] || [];

    const result = compareArrays(mine, theirs);

    const categoryTotal = new Set([...mine, ...theirs]).size;

    total += categoryTotal;
    matched += result.common.length;

    result.common.forEach(item => {
      common.push(`${item}`);
    });

    result.different.forEach(item => {
      different.push(`${item}`);
    });
  });

  const percentage = total === 0
    ? 0
    : Math.round((matched / total) * 100);

  return {
    percentage,
    common,
    different
  };
}


// نمایش ویژگی‌ها
function renderFeatures(container, items, emptyText) {
  container.replaceChildren();

  if (!items.length) {
    const empty = document.createElement("p");
    empty.className = "feature-item";
    empty.textContent = emptyText;
    container.appendChild(empty);
    return;
  }

  items.slice(0, 10).forEach(item => {
    const element = document.createElement("span");

    element.className = "feature-item";
    element.textContent = item;

    container.appendChild(element);
  });
}


// ساخت معرفی اختصاصی
function createDescription(user, result) {
  const name = user.firstName || "این کاربر";

  if (result.common.length >= 5) {
    return `خب خب! 😈 ${name} و تو کلی نقطه مشترک دارید! از شخصیت گرفته تا علایق. ظاهراً کلی موضوع برای گپ زدن پیدا می‌شه! 😂`;
  }

  if (result.common.length >= 2) {
    return `${name} و تو چندتا ویژگی جالب مشترک دارید! شاید سلیقه‌هاتون بیشتر از چیزی که فکر می‌کنی به هم نزدیک باشه. 👀`;
  }

  return `${name} با تو تفاوت‌هایی داره؛ ولی همین تفاوت‌ها می‌تونن فرصت آشنایی با سلیقه‌ها و علایق تازه باشن! ✨`;
}


// نمایش کارت
function showProfile(index) {
  if (!profiles.length) return;

  currentIndex = index;

  const user = profiles[currentIndex];
  const result = user.similarity;

  profileContainer.hidden = false;

  userName.textContent =
    `${user.firstName} ${user.lastName}`.trim();

  userAge.textContent =
    user.age ? `${user.age} ساله` : "";

  avatarLetter.textContent =
    user.firstName?.charAt(0) || "?";

  similarityPercent.textContent =
    `${result.percentage}٪`;

  similarityBar.style.width =
    `${result.percentage}%`;

  commonCount.textContent =
    `${result.common.length} ویژگی مشترک پیدا کردیم! 🎉`;

  rank.textContent =
    `پروفایل ${currentIndex + 1} از ${profiles.length}`;

  renderFeatures(
    commonFeatures,
    result.common,
    "فعلاً ویژگی مشترک ثبت‌شده‌ای ندارید!"
  );

  renderFeatures(
    differentFeatures,
    result.different,
    "همه پاسخ‌های ثبت‌شده‌تون مشترکه! 😎"
  );

  aiDescription.textContent =
    createDescription(user, result);

  nextButton.textContent =
    currentIndex === profiles.length - 1
      ? "از اول ببینیم؟ 🔄"
      : "نفر بعدی رو ببینم 😎";
}


// دریافت کاربران
async function loadProfiles(user) {
  try {
    loadingMessage.textContent =
      "داریم آدم‌های هم‌سلیقه رو پیدا می‌کنیم... 🔍";

    const token = await user.getIdToken();

    const response = await fetch("/api/users", {
      headers: {
        Authorization: `Bearer ${token}`
      }
    });

    const result = await response.json();

    if (!response.ok || !result.success) {
      throw new Error(
        result.message || "دریافت اطلاعات ناموفق بود."
      );
    }

    const myProfile = result.myProfile;

    profiles = result.users
      .filter(person =>
        person.myProfile &&
        Object.values(person.myProfile).some(
          items => Array.isArray(items) && items.length
        )
      )
      .map(person => ({
        ...person,
        similarity: calculateSimilarity(
          myProfile,
          person.myProfile
        )
      }))
      .sort((a, b) =>
        b.similarity.percentage - a.similarity.percentage
      );

    loadingMessage.textContent = "";

    if (!profiles.length) {
      message.textContent =
        "هنوز کسی پروفایل کامل ثبت نکرده! یکم بعد دوباره سر بزن. 👀";

      nextButton.disabled = true;
      chatButton.disabled = true;
      return;
    }

    message.textContent = "";

    showProfile(0);

  } catch (error) {
    loadingMessage.textContent = "";

    message.textContent =
      error.message || "یه مشکلی پیش اومده! 😅";

    message.className = "message error";
  }
}


// نفر بعدی
nextButton.addEventListener("click", () => {
  if (!profiles.length) return;

  const nextIndex =
    currentIndex >= profiles.length - 1
      ? 0
      : currentIndex + 1;

  showProfile(nextIndex);
});


// شروع گفتگو
chatButton.addEventListener("click", () => {
  if (!profiles.length) return;

  const selectedUser = profiles[currentIndex];

  sessionStorage.setItem(
    "selectedUser",
    JSON.stringify(selectedUser)
  );

  window.location.href = "chat.html";
});


// بازگشت
backButton.addEventListener("click", () => {
  window.location.href = "users.html";
});


// بررسی ورود کاربر
onAuthStateChanged(auth, user => {
  if (!user) {
    window.location.href = "login.html";
    return;
  }

  currentUser = user;
  loadProfiles(currentUser);
});
