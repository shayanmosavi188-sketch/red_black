import "./notify.css";

// ==============================
// اعلان‌های بالای صفحه
//  - کسی که چالش رو فرستاده بود: «قبول کرد» یا «رد کرد» + دکمه‌ی ورود به چالش
//  - کسی که لینک دعوت فرستاده بود: «یه نفر با لینکت وارد بازی شد» + دکمه‌ی ورود به بازی
// ==============================

const POLL_MS = 8000;
const MAX_POLL_MS = 60000;

let started = false;
let timer = null;
let stack = null;
let failures = 0;

const banners = new Map();

const fa = value => Number(value).toLocaleString("fa-IR");

function ensureStack() {
  if (stack) return stack;

  stack = document.createElement("div");
  stack.className = "notify-stack";
  stack.setAttribute("role", "region");
  stack.setAttribute("aria-live", "polite");

  document.body.appendChild(stack);

  return stack;
}

async function postDismiss(body) {
  try {
    await fetch("/api/challenge/notifications", {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body)
    });
  } catch (error) {
    console.warn("Notification dismiss failed:", error);
  }
}

function removeBanner(key) {
  const element = banners.get(key);

  if (element) {
    element.remove();
    banners.delete(key);
  }
}

function createBanner({ icon, text, buttons }) {
  const card = document.createElement("div");
  card.className = "notify-card";

  const iconElement = document.createElement("span");
  iconElement.className = "notify-icon";
  iconElement.textContent = icon;

  const textElement = document.createElement("div");
  textElement.className = "notify-text";
  textElement.textContent = text;

  const actions = document.createElement("div");
  actions.className = "notify-actions";

  buttons.forEach(item => {
    const button = document.createElement("button");

    button.type = "button";
    button.className = `notify-btn ${item.kind}`;
    button.textContent = item.label;
    button.addEventListener("click", item.onClick);

    actions.appendChild(button);
  });

  card.append(iconElement, textElement, actions);

  return card;
}

// ورود به اتاق چالش (همون کلیدهایی که challenge-room.js می‌خونه)
function enterChallenge(challengeId) {
  try {
    sessionStorage.setItem(
      "acceptedChallenge",
      JSON.stringify({ challengeId, status: "accepted" })
    );
  } catch (error) {
    console.warn(error);
  }

  window.location.href = "./challenge-room.html";
}

function buildWanted(data) {
  const wanted = [];

  (data.challenges || []).forEach(item => {
    const key = `challenge:${item.challengeId}`;

    if (item.status === "accepted") {
      wanted.push({
        key,
        icon: "🎮",
        text: `${item.opponentName} چالش رو قبول کرد! 🔥 بیا وارد بازی بشیم.`,
        buttons: [
          {
            kind: "primary",
            label: "ورود به چالش",
            onClick: () => enterChallenge(item.challengeId)
          },
          {
            kind: "ghost",
            label: "بعداً",
            onClick: () => {
              removeBanner(key);
              postDismiss({ kind: "challenge", challengeId: item.challengeId });
            }
          }
        ]
      });
    } else {
      wanted.push({
        key,
        icon: "🤝",
        text: `${item.opponentName} این بار چالش رو قبول نکرد. مشکلی نیست!`,
        buttons: [
          {
            kind: "ghost",
            label: "باشه",
            onClick: () => {
              removeBanner(key);
              postDismiss({ kind: "challenge", challengeId: item.challengeId });
            }
          }
        ]
      });
    }
  });

  if (data.inviteVisits > 0) {
    const count = data.inviteVisits;

    wanted.push({
      key: "invite",
      icon: "🎉",
      text:
        count === 1
          ? "یه نفر با لینک دعوتت وارد بازی شد!"
          : `${fa(count)} نفر با لینک دعوتت وارد بازی شدن!`,
      buttons: [
        {
          kind: "primary",
          label: "ورود به بازی",
          onClick: async () => {
            removeBanner("invite");
            await postDismiss({ kind: "invite" });
            window.location.href = "./invite.html";
          }
        },
        {
          kind: "ghost",
          label: "باشه",
          onClick: () => {
            removeBanner("invite");
            postDismiss({ kind: "invite" });
          }
        }
      ]
    });
  }

  return wanted;
}

function render(data) {
  const wanted = buildWanted(data);
  const wantedKeys = new Set(wanted.map(item => item.key));

  // اعلان‌هایی که دیگه لازم نیستن حذف می‌شن
  [...banners.keys()].forEach(key => {
    if (!wantedKeys.has(key)) removeBanner(key);
  });

  // اعلان‌های جدید اضافه می‌شن (اعلان‌های موجود دست نمی‌خورن تا چشمک نزنن)
  wanted.forEach(item => {
    if (banners.has(item.key)) return;

    const card = createBanner(item);

    ensureStack().appendChild(card);
    banners.set(item.key, card);
  });
}

function scheduleNext() {
  clearTimeout(timer);

  if (document.visibilityState === "hidden") return;

  const delay =
    failures > 0 ? Math.min(POLL_MS * 2 ** failures, MAX_POLL_MS) : POLL_MS;

  timer = setTimeout(poll, delay);
}

async function poll() {
  try {
    // fetch ساده (نه apiFetch): خطای ورود نباید کاربر رو وسط کارش به صفحه‌ی ورود ببره
    const response = await fetch("/api/challenge/notifications", {
      cache: "no-store",
      credentials: "same-origin"
    });

    if (response.status === 401) {
      failures = 0;
      return;
    }

    const data = await response.json();

    if (!response.ok || !data?.success) {
      throw new Error("notifications failed");
    }

    failures = 0;
    render(data);
  } catch (error) {
    failures++;
    console.warn("Notifications poll failed:", error);
  } finally {
    scheduleNext();
  }
}

// این تابع رو توی صفحه‌هایی صدا بزن که کاربر وارد شده
export function startNotifications() {
  if (started) return;

  started = true;

  poll();

  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") {
      clearTimeout(timer);
      poll();
    }
  });
                  }
