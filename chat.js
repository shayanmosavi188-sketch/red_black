import { getCurrentUser, apiFetch } from "./auth-client.js";

const chatTitle = document.getElementById("chatTitle");
const chatBox = document.getElementById("chatBox");
const message = document.getElementById("message");
const chatForm = document.getElementById("chatForm");
const messageInput = document.getElementById("messageInput");
const sendBtn = document.getElementById("sendBtn");
const backBtn = document.getElementById("backBtn");

// هر چند ثانیه یه بار پیام‌های جدید رو می‌گیریم (به‌جای اتصال زنده‌ی فایربیس)
const POLL_MS = 3000;
const MAX_POLL_MS = 30000;

let currentUser = null;
let selectedUser = null;

let lastCreatedAtMs = 0;
const seenMessageIds = new Set();

let pollTimer = null;
let isPolling = false;
let failures = 0;
let firstLoadDone = false;

try {
  selectedUser = JSON.parse(sessionStorage.getItem("selectedUser"));
} catch {
  selectedUser = null;
}

backBtn.addEventListener("click", () => {
  window.location.href = "users.html";
});

// پیام وضعیت (#message داخل chatBox هست؛ پاکش نمی‌کنیم، فقط نشون یا مخفیش می‌کنیم)
function showStatus(text, type = "") {
  message.textContent = text;
  message.className = type;
  message.hidden = !text;
}

async function readJson(response) {
  try {
    return await response.json();
  } catch (error) {
    return null;
  }
}

function isNearBottom() {
  return chatBox.scrollHeight - chatBox.scrollTop - chatBox.clientHeight < 80;
}

function renderMessages(messages) {
  const stickToBottom = !firstLoadDone || isNearBottom();
  let added = 0;

  messages.forEach((item) => {
    if (seenMessageIds.has(item.id)) return;

    seenMessageIds.add(item.id);

    const element = document.createElement("div");

    element.className =
      item.senderId === currentUser.uid
        ? "message sent"
        : "message received";

    // فقط متن ساده؛ هیچ‌وقت innerHTML برای پیام‌ها استفاده نمی‌شه
    element.textContent = item.text;

    chatBox.appendChild(element);

    if (item.createdAtMs > lastCreatedAtMs) {
      lastCreatedAtMs = item.createdAtMs;
    }

    added++;
  });

  if (!firstLoadDone) {
    firstLoadDone = true;

    if (seenMessageIds.size === 0) {
      showStatus("هنوز پیامی نیست. اولین پیام رو تو بفرست! 👋");
    } else {
      showStatus("");
    }
  } else if (added > 0) {
    showStatus("");
  }

  if (added > 0 && stickToBottom) {
    chatBox.scrollTop = chatBox.scrollHeight;
  }
}

function scheduleNextPoll() {
  clearTimeout(pollTimer);

  // وقتی تب پنهانه، درخواست نمی‌فرستیم
  if (document.visibilityState === "hidden") return;

  const delay =
    failures > 0
      ? Math.min(POLL_MS * 2 ** failures, MAX_POLL_MS)
      : POLL_MS;

  pollTimer = setTimeout(fetchMessages, delay);
}

async function fetchMessages() {
  if (isPolling) return;

  isPolling = true;

  try {
    let url = `/api/chat?with=${encodeURIComponent(selectedUser.id)}`;

    if (lastCreatedAtMs > 0) {
      url += `&after=${lastCreatedAtMs}`;
    }

    const response = await apiFetch(url);
    const result = await readJson(response);

    if (!response.ok || !result?.success) {
      throw new Error(result?.message || "دریافت پیام‌ها ناموفق بود.");
    }

    failures = 0;

    renderMessages(result.messages || []);
  } catch (error) {
    failures++;

    console.error("Fetch messages error:", error);

    // با یه خطای گذرا پیام نشون نمی‌دیم؛ از خطای دوم به بعد آره
    if (failures >= 2) {
      showStatus("اتصال برقرار نیست. دوباره تلاش می‌کنیم...", "error");
    }
  } finally {
    isPolling = false;
    scheduleNextPoll();
  }
}

chatForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const text = messageInput.value.trim();

  if (!text || !currentUser || !selectedUser) return;

  sendBtn.disabled = true;

  try {
    const response = await apiFetch("/api/chat", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        with: selectedUser.id,
        text
      })
    });

    const result = await readJson(response);

    if (!response.ok || !result?.success) {
      throw new Error(result?.message || "ارسال پیام انجام نشد.");
    }

    messageInput.value = "";
    showStatus("");

    // بلافاصله پیام‌ها رو به‌روز می‌کنیم تا پیام خودش زود ظاهر بشه
    clearTimeout(pollTimer);
    fetchMessages();
  } catch (error) {
    console.error("Send message error:", error);

    showStatus(error.message || "ارسال پیام انجام نشد.", "error");
  } finally {
    sendBtn.disabled = false;
  }
});

// وقتی کاربر به تب برگرده، فوراً به‌روز می‌کنیم
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible" && currentUser && selectedUser) {
    clearTimeout(pollTimer);
    fetchMessages();
  }
});

window.addEventListener("beforeunload", () => {
  clearTimeout(pollTimer);
});

async function initializeChat() {
  try {
    currentUser = await getCurrentUser();
  } catch (error) {
    // مشکل شبکه یا سرور؛ کاربر رو به‌اشتباه به صفحه‌ی ورود نمی‌فرستیم
    showStatus(error.message || "خطا در اتصال به سرور.", "error");
    return;
  }

  if (!currentUser) {
    window.location.href = "login.html";
    return;
  }

  if (
    !selectedUser ||
    !selectedUser.id ||
    selectedUser.id === currentUser.uid
  ) {
    window.location.href = "users.html";
    return;
  }

  chatTitle.textContent =
    [selectedUser.firstName, selectedUser.lastName]
      .filter(Boolean)
      .join(" ") || "گفت‌وگو";

  showStatus("در حال دریافت پیام‌ها...");

  fetchMessages();
}

initializeChat();
