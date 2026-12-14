import { getCurrentUser, logout, apiFetch } from "./auth-client.js";
import { startNotifications } from "./notify.js";

// ==============================
// عناصر صفحه
// ==============================

const greeting = document.getElementById("greeting");
const chatList = document.getElementById("chatList");
const quizList = document.getElementById("quizList");
const challengeList = document.getElementById("challengeList");
const message = document.getElementById("message");
const logoutBtn = document.getElementById("logoutBtn");

const fa = value => Number(value).toLocaleString("fa-IR");

let lastLoadAt = 0;

// ==============================
// ابزارهای کوچک
// ==============================

// ساخت المان؛ متن‌ها فقط با textContent گذاشته می‌شن (امن در برابر کد مخرب)
function el(tag, className, text) {
  const element = document.createElement(tag);

  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;

  return element;
}

function showMessage(text, isError = false) {
  message.textContent = text;
  message.className = isError ? "error" : "";
}

function timeAgo(ms) {
  if (!ms) return "";

  const diff = Math.max(0, Date.now() - ms);

  const minute = 60 * 1000;
  const hour = 60 * minute;
  const day = 24 * hour;

  if (diff < minute) return "همین الان";
  if (diff < hour) return `${fa(Math.floor(diff / minute))} دقیقه پیش`;
  if (diff < day) return `${fa(Math.floor(diff / hour))} ساعت پیش`;
  if (diff < 7 * day) return `${fa(Math.floor(diff / day))} روز پیش`;

  return new Intl.DateTimeFormat("fa-IR", { dateStyle: "medium" }).format(
    new Date(ms)
  );
}

function showEmpty(container, text) {
  container.replaceChildren(el("p", "history-empty", text));
}

function linkButton(label, href, kind) {
  const link = el("a", `mini-btn ${kind}`, label);

  link.href = href;

  return link;
}

function actionButton(label, kind, onClick) {
  const button = el("button", `mini-btn ${kind}`, label);

  button.type = "button";
  button.addEventListener("click", onClick);

  return button;
}

// ==============================
// تاریخچه‌ی چت
// ==============================

function openChat(chat) {
  try {
    sessionStorage.setItem(
      "selectedUser",
      JSON.stringify({
        id: chat.userId,
        firstName: chat.firstName,
        lastName: ""
      })
    );
  } catch (error) {
    console.warn(error);
  }

  window.location.href = "chat.html";
}

const chatHeading = document.querySelector("#chatSection h2");

function renderChats(chats) {
  const unreadCount = chats.filter(chat => chat.unread).length;

  chatHeading.textContent =
    unreadCount > 0
      ? `💬 تاریخچه چت (${fa(unreadCount)} پیام جدید)`
      : "💬 تاریخچه چت";

  if (!chats.length) {
    showEmpty(
      chatList,
      "هنوز با کسی گفتگو نکردی. از بخش «تایپ‌ت» یه نفر رو پیدا کن و بهش پیام بده! 💬"
    );
    return;
  }

  chatList.replaceChildren();

  chats.forEach(chat => {
    const item = el("button", chat.unread ? "history-item unread" : "history-item");
    item.type = "button";

    const body = el("span", "item-body");

    body.append(
      el("span", "item-title", chat.firstName),
      el(
        "span",
        "item-text",
        `${chat.lastSenderIsMe ? "تو: " : ""}${chat.lastText}`
      )
    );

    if (chat.unread) body.append(el("span", "chip", "پیام جدید"));

    item.append(
      el("span", "item-avatar", chat.firstName.charAt(0) || "؟"),
      body,
      el("span", "item-meta", timeAgo(chat.atMs))
    );

    item.addEventListener("click", () => openChat(chat));

    chatList.appendChild(item);
  });
}

// ==============================
// تاریخچه‌ی آزمون و درخواست‌ها
// ==============================

function quizRow({ icon, title, text, chip, chipClass, action }) {
  const row = el("div", "history-item");

  const body = el("div", "item-body");

  body.append(el("span", "item-title", title));

  if (text) body.append(el("span", "item-text", text));

  if (chip) body.append(el("span", `chip ${chipClass || ""}`, chip));

  const actions = el("div", "item-actions");

  if (action) actions.append(linkButton(action.label, action.href, action.kind));

  row.append(el("span", "item-icon", icon), body, actions);

  return row;
}

function renderQuizzes(quizzes) {
  const rows = [];

  const taste = quizzes.taste;

  rows.push(
    quizRow({
      icon: "🧠",
      title: "آزمون سلیقه و رد فلگ‌ها",
      text: taste.done ? `آخرین بار: ${timeAgo(taste.atMs)}` : "هنوز انجامش ندادی.",
      chip: taste.done ? "کامل شده ✓" : "ناتمام",
      chipClass: taste.done ? "ok" : "wait",
      action: {
        label: taste.done ? "ویرایش" : "شروع",
        href: "preferences.html",
        kind: taste.done ? "ghost" : "primary"
      }
    })
  );

  const profile = quizzes.profile;

  rows.push(
    quizRow({
      icon: "✨",
      title: "پروفایل شخصی",
      text: profile.done ? `آخرین بار: ${timeAgo(profile.atMs)}` : "هنوز کامل نکردی.",
      chip: profile.done ? "کامل شده ✓" : "ناتمام",
      chipClass: profile.done ? "ok" : "wait",
      action: {
        label: profile.done ? "ویرایش" : "شروع",
        href: "profile.html",
        kind: profile.done ? "ghost" : "primary"
      }
    })
  );

  const game = quizzes.game;
  const started = game.progress > 0;

  rows.push(
    quizRow({
      icon: "🕹️",
      title: "بازی دعوتی",
      text: started
        ? `${fa(game.progress)}٪ تکمیل • ${fa(game.score)} امتیاز • ${timeAgo(game.atMs)}`
        : "هنوز شروع نکردی.",
      chip: game.progress >= 100 ? "کامل شده ✓" : started ? "در جریان" : "",
      chipClass: game.progress >= 100 ? "ok" : "wait",
      action: {
        label: started ? "ادامه" : "بازی",
        href: "invite.html",
        kind: started ? "ghost" : "primary"
      }
    })
  );

  const link = quizzes.inviteLink;

  rows.push(
    quizRow({
      icon: "🔗",
      title: "درخواست‌های بازی (لینک دعوت)",
      text:
        link.visits > 0
          ? `${fa(link.visits)} نفر با لینکت وارد شدن • ${timeAgo(link.lastAtMs)}`
          : "هنوز کسی با لینک دعوتت وارد نشده.",
      action: { label: "ساخت لینک", href: "type-users.html", kind: "ghost" }
    })
  );

  quizList.replaceChildren(...rows);
}

// ==============================
// تاریخچه‌ی چالش و درخواست‌ها
// ==============================

function enterChallenge(challengeId) {
  try {
    sessionStorage.setItem(
      "acceptedChallenge",
      JSON.stringify({ challengeId, status: "accepted" })
    );
  } catch (error) {
    console.warn(error);
  }

  window.location.href = "challenge-room.html";
}

async function respondToChallenge(challengeId, action, buttons) {
  buttons.forEach(button => {
    button.disabled = true;
  });

  showMessage("");

  try {
    const response = await apiFetch("/api/challenge/respond", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ challengeId, action })
    });

    let result = null;

    try {
      result = await response.json();
    } catch (parseError) {
      // سرور جواب JSON نداده
    }

    if (!response.ok || !result?.success) {
      throw new Error(result?.message || "ثبت پاسخ ناموفق بود.");
    }

    if (action === "accept") {
      enterChallenge(challengeId);
      return;
    }

    await loadDashboard();
  } catch (error) {
    showMessage(error.message || "ثبت پاسخ با مشکل مواجه شد.", true);

    buttons.forEach(button => {
      button.disabled = false;
    });
  }
}

function describeChallenge(challenge) {
  const name = challenge.opponent.firstName;
  const id = challenge.challengeId;

  const isReceiver = challenge.role === "receiver";

  if (challenge.status === "pending" && isReceiver) {
    return {
      icon: "💌",
      title: `${name} تو رو به چالش دعوت کرده`,
      chip: "منتظر جواب تو",
      chipClass: "wait",
      respond: true
    };
  }

  if (challenge.status === "pending") {
    return {
      icon: "⏳",
      title: `دعوت تو برای ${name}`,
      chip: `منتظر پاسخ ${name}`,
      chipClass: "wait"
    };
  }

  if (challenge.status === "accepted" && !challenge.myFinished) {
    return {
      icon: "🎮",
      title: `چالش با ${name} در جریانه`,
      chip: "ادامه بده",
      chipClass: "ok",
      actions: [["ورود به چالش", "primary", () => enterChallenge(id)]]
    };
  }

  if (challenge.status === "accepted") {
    return {
      icon: "🔒",
      title: `چالش با ${name}`,
      chip: `جواب‌هات ثبت شد؛ منتظر ${name}`,
      chipClass: "wait",
      actions: [["اتاق چالش", "ghost", () => enterChallenge(id)]]
    };
  }

  if (challenge.status === "completed") {
    return {
      icon: "🏆",
      title: `چالش با ${name} تموم شد`,
      chip: "نتیجه آماده‌ست",
      chipClass: "ok",
      href: [
        "نتیجه",
        `challenge-result.html?challengeId=${encodeURIComponent(id)}`
      ]
    };
  }

  if (challenge.status === "rejected") {
    return {
      icon: "🤝",
      title: isReceiver
        ? `تو چالش ${name} رو رد کردی`
        : `${name} چالش رو قبول نکرد`,
      chip: "رد شد",
      chipClass: "wait"
    };
  }

  return null;
}

function renderChallenges(challenges) {
  challengeList.replaceChildren();

  const rows = [];

  challenges.forEach(challenge => {
    const info = describeChallenge(challenge);

    if (!info) return;

    const row = el("div", "history-item");

    const body = el("div", "item-body");

    body.append(
      el("span", "item-title", info.title),
      el("span", `chip ${info.chipClass}`, info.chip)
    );

    const actions = el("div", "item-actions");

    if (info.respond) {
      const accept = actionButton("قبول", "primary", () =>
        respondToChallenge(challenge.challengeId, "accept", [accept, reject])
      );

      const reject = actionButton("رد", "ghost", () =>
        respondToChallenge(challenge.challengeId, "reject", [accept, reject])
      );

      actions.append(accept, reject);
    }

    (info.actions || []).forEach(([label, kind, onClick]) => {
      actions.append(actionButton(label, kind, onClick));
    });

    if (info.href) {
      actions.append(linkButton(info.href[0], info.href[1], "primary"));
    }

    row.append(
      el("span", "item-icon", info.icon),
      body,
      el("span", "item-meta", timeAgo(challenge.atMs)),
      actions
    );

    rows.push(row);
  });

  if (!rows.length) {
    showEmpty(
      challengeList,
      "هنوز چالشی نداشتی. از بخش «تایپ‌ت» یه نفر رو انتخاب کن و دعوتش کن! 🎮"
    );
  } else {
    challengeList.replaceChildren(...rows);
  }

  const cta = el("a", "history-cta", "🎮 چالش جدید: انتخاب از هم‌تایپ‌ها ←");
  cta.href = "type-users.html";

  challengeList.appendChild(cta);
}

// ==============================
// دریافت اطلاعات
// ==============================

async function loadDashboard() {
  const response = await apiFetch("/api/profile?action=dashboard");

  let result = null;

  try {
    result = await response.json();
  } catch (parseError) {
    // سرور جواب JSON نداده
  }

  if (!response.ok || !result?.success) {
    throw new Error(result?.message || "دریافت اطلاعات ناموفق بود.");
  }

  renderChats(result.chats || []);
  renderQuizzes(result.quizzes);
  renderChallenges(result.challenges || []);

  lastLoadAt = Date.now();
}

async function initialize() {
  let user = null;

  try {
    user = await getCurrentUser();
  } catch (error) {
    // مشکل شبکه یا سرور؛ کاربر رو به‌اشتباه به صفحه‌ی ورود نمی‌فرستیم
    showMessage(error.message || "خطا در اتصال به سرور.", true);
    return;
  }

  if (!user) {
    window.location.href = "login.html";
    return;
  }

  greeting.textContent = user.firstName ? `سلام ${user.firstName} 👋` : "سلام 👋";

  startNotifications();

  try {
    await loadDashboard();
  } catch (error) {
    showEmpty(chatList, "دریافت نشد.");
    showEmpty(quizList, "دریافت نشد.");
    showEmpty(challengeList, "دریافت نشد.");

    showMessage(error.message || "خطا در دریافت اطلاعات.", true);
  }
}

// پیام‌های تازه بدون رفرش صفحه دیده بشن: هر ۱۵ ثانیه فقط تاریخچه‌ی چت به‌روز می‌شه
const CHAT_REFRESH_MS = 15000;

async function refreshChats() {
  if (document.visibilityState !== "visible" || !lastLoadAt) return;

  try {
    const response = await fetch("/api/profile?action=dashboard&part=chats", {
      cache: "no-store",
      credentials: "same-origin"
    });

    if (!response.ok) return;

    const result = await response.json();

    if (result?.success) renderChats(result.chats || []);
  } catch (error) {
    console.warn("Chat refresh failed:", error);
  }
}

setInterval(refreshChats, CHAT_REFRESH_MS);

// وقتی کاربر به صفحه برمی‌گرده، اگه مدتی گذشته باشه اطلاعات تازه می‌شه
document.addEventListener("visibilitychange", () => {
  if (
    document.visibilityState === "visible" &&
    lastLoadAt &&
    Date.now() - lastLoadAt > 30000
  ) {
    loadDashboard().catch(error => console.warn(error));
  }
});

logoutBtn.addEventListener("click", async () => {
  try {
    await logout();
    sessionStorage.removeItem("selectedUser");
    window.location.href = "login.html";
  } catch (error) {
    showMessage("خروج از حساب انجام نشد.", true);
  }
});

initialize();
