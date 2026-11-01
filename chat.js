
const chatBox = document.getElementById("chatBox");
const chatForm = document.getElementById("chatForm");
const messageInput = document.getElementById("messageInput");
const sendBtn = document.getElementById("sendBtn");
const chatTitle = document.getElementById("chatTitle");
const backBtn = document.getElementById("backBtn");

const token = localStorage.getItem("userToken");
const currentUser = JSON.parse(
  localStorage.getItem("userInfo") || "null"
);

const selectedUser = JSON.parse(
  sessionStorage.getItem("selectedUser") || "null"
);

if (!token || !currentUser) {
  window.location.replace("login.html");
}

if (!selectedUser) {
  window.location.replace("users.html");
}

if (token && currentUser && selectedUser) {
  chatTitle.textContent = `گفت‌وگو با ${selectedUser.name}`;
}

function showMessage(text, type) {
  const item = document.createElement("div");
  item.className = `message ${type}`;
  item.textContent = text;
  chatBox.appendChild(item);
}

async function loadMessages() {
  if (!token || !selectedUser) return;

  try {
    const response = await fetch(
      `/api/messages?userId=${encodeURIComponent(selectedUser.id)}`,
      {
        method: "GET",
        headers: {
          "x-user-token": token
        }
      }
    );

    const result = await response.json();

    if (!response.ok || !result.success) {
      throw new Error(result.message || "دریافت پیام‌ها ناموفق بود.");
    }

    chatBox.innerHTML = "";

    if (!result.messages || result.messages.length === 0) {
      const empty = document.createElement("p");
      empty.textContent = "هنوز پیامی ردوبدل نشده است.";
      chatBox.appendChild(empty);
      return;
    }

    result.messages.forEach((msg) => {
      const type = Number(msg.sender_id) === Number(currentUser.id)
        ? "sent"
        : "received";

      showMessage(msg.message, type);
    });

    chatBox.scrollTop = chatBox.scrollHeight;

  } catch (error) {
    console.error(error);
  }
}

chatForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const message = messageInput.value.trim();

  if (!message) return;

  sendBtn.disabled = true;

  try {
    const response = await fetch("/api/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-user-token": token
      },
      body: JSON.stringify({
        receiverId: selectedUser.id,
        message: message
      })
    });

    const result = await response.json();

    if (!response.ok || !result.success) {
      throw new Error(result.message || "ارسال پیام انجام نشد.");
    }

    messageInput.value = "";
    await loadMessages();

  } catch (error) {
    alert(error.message || "ارتباط با سرور برقرار نشد.");
  } finally {
    sendBtn.disabled = false;
    messageInput.focus();
  }
});

backBtn.addEventListener("click", () => {
  window.location.href = "users.html";
});

if (token && selectedUser) {
  loadMessages();
  setInterval(loadMessages, 5000);
}
