
import { auth, db } from "./firebase.js";
import { onAuthStateChanged } from "firebase/auth";
import {
  collection,
  doc,
  setDoc,
  addDoc,
  query,
  orderBy,
  onSnapshot,
  serverTimestamp
} from "firebase/firestore";

const chatTitle = document.getElementById("chatTitle");
const chatBox = document.getElementById("chatBox");
const message = document.getElementById("message");
const chatForm = document.getElementById("chatForm");
const messageInput = document.getElementById("messageInput");
const sendBtn = document.getElementById("sendBtn");
const backBtn = document.getElementById("backBtn");

let currentUser = null;
let selectedUser = null;
let unsubscribeMessages = null;
let chatId = null;

try {
  selectedUser = JSON.parse(
    sessionStorage.getItem("selectedUser")
  );
} catch {
  selectedUser = null;
}

backBtn.addEventListener("click", () => {
  window.location.href = "users.html";
});

onAuthStateChanged(auth, async (user) => {
  if (!user) {
    window.location.href = "login.html";
    return;
  }

  currentUser = user;

  if (
    !selectedUser ||
    !selectedUser.id ||
    selectedUser.id === currentUser.uid
  ) {
    window.location.href = "users.html";
    return;
  }

  chatTitle.textContent =
    `${selectedUser.firstName} ${selectedUser.lastName}`;

  const participants = [
    currentUser.uid,
    selectedUser.id
  ].sort();

  chatId = participants.join("_");

  try {
    const chatRef = doc(db, "chats", chatId);

    await setDoc(
      chatRef,
      {
        participants,
        updatedAt: serverTimestamp()
      },
      { merge: true }
    );

    const messagesRef = collection(
      db,
      "chats",
      chatId,
      "messages"
    );

    const messagesQuery = query(
      messagesRef,
      orderBy("createdAt", "asc")
    );

    unsubscribeMessages = onSnapshot(
      messagesQuery,
      (snapshot) => {
        chatBox.replaceChildren();

        snapshot.forEach((messageDoc) => {
          const data = messageDoc.data();

          const item = document.createElement("div");

          item.className =
            data.senderId === currentUser.uid
              ? "message sent"
              : "message received";

          item.textContent = data.text || "";

          chatBox.appendChild(item);
        });

        chatBox.scrollTop = chatBox.scrollHeight;
      },
      (error) => {
        message.textContent =
          "دریافت پیام‌ها با خطا مواجه شد.";
        message.className = "error";
        console.error("Messages listener error:", error);
      }
    );

  } catch (error) {
    message.textContent =
      "اتصال به گفت‌وگو انجام نشد.";
    message.className = "error";
    console.error("Chat setup error:", error);
  }
});

chatForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const text = messageInput.value.trim();

  if (!text || !currentUser || !chatId) return;

  sendBtn.disabled = true;

  try {
    await addDoc(
      collection(db, "chats", chatId, "messages"),
      {
        text,
        senderId: currentUser.uid,
        createdAt: serverTimestamp()
      }
    );

    messageInput.value = "";
    message.textContent = "";

  } catch (error) {
    message.textContent = "ارسال پیام انجام نشد.";
    message.className = "error";
    console.error("Send message error:", error);

  } finally {
    sendBtn.disabled = false;
  }
});

window.addEventListener("beforeunload", () => {
  if (unsubscribeMessages) {
    unsubscribeMessages();
  }
});
