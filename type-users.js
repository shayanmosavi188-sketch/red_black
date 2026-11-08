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
const challengeButton = document.getElementById("challengeButton");
const backButton = document.getElementById("backButton");

let profiles = [];
let currentIndex = 0;

// دسته‌بندی ویژگی‌ها
const categories = [
  { key: "personality", title: "شخصیت" },
  { key: "style", title: "استایل" },
  { key: "interests", title: "علایق" }
];

// تبدیل جزئیات به نقشه کدها
function createFeatureMap(details) {
  const map = new Map();

  if (!Array.isArray(details)) return map;

  details.forEach(item => {
    if (
      !item ||
      !Number.isInteger(item.featureId) ||
      !categories.some(category => category.key === item.category)
    ) {
      return;
    }

    const key = `${item.category}:${item.featureId}`;

    if (!map.has(key)) {
      map.set(key, {
        category: item.category,
        featureId: item.featureId,
        label: item.label || "ویژگی ثبت‌شده"
      });
    }
  });

  return map;
}

// مقایسه ویژگی‌ها
function calculateSimilarity(myDetails, otherDetails) {
  const mine = createFeatureMap(myDetails);
  const theirs = createFeatureMap(otherDetails);

  const common = [];
  const different = [];

  let total = 0;
  let matched = 0;

  categories.forEach(category => {
    const myCategory = [...mine.values()].filter(
      item => item.category === category.key
    );

    const otherCategory = [...theirs.values()].filter(
      item => item.category === category.key
    );

    const myCodes = new Set(
      myCategory.map(item => item.featureId)
    );

    const otherCodes = new Set(
      otherCategory.map(item => item.featureId)
    );

    const allCodes = new Set([
      ...myCodes,
      ...otherCodes
    ]);

    const sharedCodes = [...myCodes].filter(
      code => otherCodes.has(code)
    );

    total += allCodes.size;
    matched += sharedCodes.length;

    sharedCodes.forEach(code => {
      const feature = myCategory.find(
        item => item.featureId === code
      );

      common.push({
        category: category.title,
        label: feature?.label || "ویژگی مشترک"
      });
    });

    myCategory
      .filter(item => !otherCodes.has(item.featureId))
      .forEach(item => {
        different.push({
          category: category.title,
          label: item.label
        });
      });

    otherCategory
      .filter(item => !myCodes.has(item.featureId))
      .forEach(item => {
        different.push({
          category: category.title,
          label: item.label
        });
      });
  });

  const percentage = total
    ? Math.round((matched / total) * 100)
    : 0;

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

  if (count >= 8) {
    return `خب! 😎 تو و ${name} کلی ویژگی مشترک دارید. از شخصیت گرفته تا علایق؛ کلی موضوع مشترک برای گفتگو پیدا می‌شه!`;
  }

  if (count >= 4) {
    return `${name} چند ویژگی جالب مشترک با تو داره! 👀 شاید سلیقه‌هاتون در بعضی زمینه‌ها خیلی به هم نزدیک باشه.`;
  }

  if (count > 0) {
    return `تو و ${name} چند نقطه مشترک دارید. تفاوت‌ها هم می‌تونن فرصت آشنایی با علایق جدید باشن! ✨`;
  }

  return `فعلاً ویژگی مشترک ثبت‌شده‌ای پیدا نکردیم؛ اما همیشه می‌شه از سلیقه‌های متفاوت چیزهای تازه یاد گرفت!`;
}

// نمایش کارت کاربر
function showProfile(index) {
  if (!profiles.length) return;

  currentIndex = index;

  const user = profiles[currentIndex];
  const result = user.similarity;

  profileContainer.hidden = false;

  userName.textContent =
    `${user.firstName} ${user.lastName}`.trim() || "کاربر";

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

    const myDetails = Array.isArray(result.myProfileDetails)
      ? result.myProfileDetails
      : [];

    if (!myDetails.some(item => Number.isInteger(item.featureId))) {
      loadingMessage.textContent = "";

      message.textContent =
        "اول پروفایل شخصی خودت رو کامل کن تا بتونیم افراد هم‌سلیقه رو پیدا کنیم! 👀";

      profileContainer.hidden = true;
      return;
    }

    profiles = (result.users || [])
      .filter(person =>
        Array.isArray(person.profileDetails) &&
        person.profileDetails.some(
          item => Number.isInteger(item.featureId)
        )
      )
      .map(person => ({
        ...person,
        similarity: calculateSimilarity(
          myDetails,
          person.profileDetails
        )
      }))
      .sort((a, b) =>
        b.similarity.percentage - a.similarity.percentage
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

// دعوت به چالش
challengeButton.addEventListener("click", () => {
  if (!profiles.length) return;

  const selectedUser = profiles[currentIndex];

  if (!selectedUser.uid) {
    message.textContent =
      "شناسه این کاربر پیدا نشد! دوباره صفحه رو بارگذاری کن.";

    return;
  }

  sessionStorage.setItem(
    "challengeOpponent",
    JSON.stringify({
      uid: selectedUser.uid,
      firstName: selectedUser.firstName || "",
      lastName: selectedUser.lastName || "",
      age: selectedUser.age || null
    })
  );

  window.location.href = "challenge.html";
});

// بازگشت
backButton.addEventListener("click", () => {
  window.location.href = "users.html";
});

// بررسی ورود
onAuthStateChanged(auth, user => {
  if (!user) {
    window.location.href = "login.html";
    return;
  }

  loadProfiles(user);
});



