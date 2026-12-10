import { adminDb } from "../lib/firebaseAdmin.js";
import { FieldValue, Timestamp } from "firebase-admin/firestore";
import { requireUid } from "../lib/session.js";
import { isBlocked, recordAttempt } from "../lib/rateLimit.js";

// GET  /api/chat?with=<uid>[&after=<ms>]  → پیام‌های گفتگو
// POST /api/chat  { with, text }          → ارسال پیام

const MAX_TEXT_LENGTH = 2000;
const INITIAL_LIMIT = 100; // تعداد پیام‌های آخر هنگام باز شدن گفتگو
const POLL_LIMIT = 200; // حداکثر پیام جدید در هر درخواست

const SEND_WINDOW_MS = 60 * 1000;
const MAX_SENDS_PER_WINDOW = 30; // ۳۰ پیام در دقیقه

// شناسه‌ی کاربر (بدون "_" چون شناسه‌ی گفتگو با "_" ساخته می‌شه)
const UID_PATTERN = /^[A-Za-z0-9-]{6,128}$/;

function chatIdFor(firstUid, secondUid) {
  return [firstUid, secondUid].sort().join("_");
}

function formatMessage(doc) {
  const data = doc.data();

  return {
    id: doc.id,
    text: typeof data.text === "string" ? data.text : "",
    senderId: typeof data.senderId === "string" ? data.senderId : "",
    createdAtMs:
      data.createdAt && typeof data.createdAt.toMillis === "function"
        ? data.createdAt.toMillis()
        : 0
  };
}

function badRequest(res, message) {
  return res.status(400).json({ success: false, message });
}

// GET /api/chat (بدون with) → فهرست گفتگوهای من (برای «تاریخچه چت»)
async function listChats(res, uid) {
  const snapshot = await adminDb
    .collection("chats")
    .where("participants", "array-contains", uid)
    .limit(50)
    .get();

  const chats = await Promise.all(
    snapshot.docs.map(async (doc) => {
      const data = doc.data();
      const otherUid = (data.participants || []).find((id) => id !== uid);

      if (!otherUid) return null;

      const [otherDoc, lastSnap] = await Promise.all([
        adminDb.collection("users").doc(otherUid).get(),
        doc.ref.collection("messages").orderBy("createdAt", "desc").limit(1).get()
      ]);

      if (!otherDoc.exists || lastSnap.empty) return null;

      const other = otherDoc.data();
      const last = formatMessage(lastSnap.docs[0]);

      return {
        id: otherUid,
        firstName: other.firstName || "",
        lastName: other.lastName || "",
        userId: other.userId || "",
        lastText: last.text,
        lastFromMe: last.senderId === uid,
        lastAtMs: last.createdAtMs
      };
    })
  );

  return res.status(200).json({
    success: true,
    chats: chats.filter(Boolean).sort((a, b) => b.lastAtMs - a.lastAtMs)
  });
}

async function listMessages(req, res, uid) {
  if (req.query.with === undefined) {
    return listChats(res, uid);
  }

  const otherUid = String(req.query.with || "");

  if (!UID_PATTERN.test(otherUid) || otherUid === uid) {
    return badRequest(res, "کاربر مقابل معتبر نیست.");
  }

  // شناسه‌ی گفتگو از روی شناسه‌ی خود کاربر ساخته می‌شه،
  // پس کسی نمی‌تونه گفتگوی دو نفر دیگه رو بخونه
  const messagesRef = adminDb
    .collection("chats")
    .doc(chatIdFor(uid, otherUid))
    .collection("messages");

  let messages;

  if (req.query.after === undefined) {
    // باز شدن گفتگو: آخرین پیام‌ها
    const snapshot = await messagesRef
      .orderBy("createdAt", "desc")
      .limit(INITIAL_LIMIT)
      .get();

    messages = snapshot.docs.map(formatMessage).reverse();
  } else {
    // به‌روزرسانی: پیام‌های جدیدتر از آخرین پیام دریافتی
    const afterMs = Number(req.query.after);

    if (!Number.isFinite(afterMs) || afterMs < 0) {
      return badRequest(res, "پارامتر نامعتبر است.");
    }

    // ">=" چون زمان در سرور دقیق‌تر از میلی‌ثانیه است؛ مرورگر تکراری‌ها رو با شناسه حذف می‌کنه
    const snapshot = await messagesRef
      .where("createdAt", ">=", Timestamp.fromMillis(afterMs))
      .orderBy("createdAt", "asc")
      .limit(POLL_LIMIT)
      .get();

    messages = snapshot.docs.map(formatMessage);
  }

  return res.status(200).json({ success: true, messages });
}

async function sendMessage(req, res, uid) {
  const { with: otherUid, text } = req.body || {};

  if (
    typeof otherUid !== "string" ||
    !UID_PATTERN.test(otherUid) ||
    otherUid === uid
  ) {
    return badRequest(res, "کاربر مقابل معتبر نیست.");
  }

  if (typeof text !== "string") {
    return badRequest(res, "متن پیام معتبر نیست.");
  }

  const cleanText = text.trim();

  if (!cleanText) {
    return badRequest(res, "پیام خالیه.");
  }

  if (cleanText.length > MAX_TEXT_LENGTH) {
    return badRequest(res, "پیام خیلی طولانیه.");
  }

  // جلوگیری از ارسال انبوه پیام
  const sendKey = `chat_send_${uid}`;

  if (await isBlocked(sendKey, MAX_SENDS_PER_WINDOW, SEND_WINDOW_MS)) {
    res.setHeader("Retry-After", String(SEND_WINDOW_MS / 1000));

    return res.status(429).json({
      success: false,
      message: "خیلی سریع پیام می‌فرستی. چند لحظه صبر کن."
    });
  }

  await recordAttempt(sendKey, SEND_WINDOW_MS);

  const otherSnapshot = await adminDb.collection("users").doc(otherUid).get();

  if (!otherSnapshot.exists) {
    return res.status(404).json({
      success: false,
      message: "کاربر مقابل پیدا نشد."
    });
  }

  const chatRef = adminDb.collection("chats").doc(chatIdFor(uid, otherUid));

  await chatRef.set(
    {
      participants: [uid, otherUid].sort(),
      updatedAt: FieldValue.serverTimestamp()
    },
    { merge: true }
  );

  const messageRef = await chatRef.collection("messages").add({
    text: cleanText,
    senderId: uid,
    createdAt: FieldValue.serverTimestamp()
  });

  return res.status(201).json({ success: true, id: messageRef.id });
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");

  if (req.method !== "GET" && req.method !== "POST") {
    return res.status(405).json({
      success: false,
      message: "متد درخواست مجاز نیست."
    });
  }

  try {
    // احراز هویت با کوکی نشست (اگه وارد نشده باشه، خودش ۴۰۱ می‌ده)
    const uid = requireUid(req, res);

    if (!uid) return;

    return req.method === "GET"
      ? await listMessages(req, res, uid)
      : await sendMessage(req, res, uid);
  } catch (error) {
    console.error("Chat API error:", error);

    return res.status(500).json({
      success: false,
      message: "عملیات گفتگو انجام نشد. دوباره تلاش کن."
    });
  }
      }

