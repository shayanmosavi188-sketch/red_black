import { adminDb } from "./firebaseAdmin.js";
import { requireUid } from "./session.js";

// GET /api/profile?action=dashboard
// همه‌ی چیزهایی که صفحه‌ی اصلی لازم داره، توی یک درخواست:
// تاریخچه‌ی چت، وضعیت آزمون‌ها و درخواست‌های بازی، تاریخچه‌ی چالش‌ها و درخواست‌هاشون

const MAX_CHATS = 20;
const MAX_CHALLENGES = 20;
const SNIPPET_LENGTH = 120;

function toMillis(value) {
  return value && typeof value.toMillis === "function" ? value.toMillis() : 0;
}

async function loadNames(ids) {
  const unique = [...new Set(ids)].filter((id) => typeof id === "string" && id);

  const snaps = await Promise.all(
    unique.map((id) => adminDb.collection("users").doc(id).get())
  );

  const names = {};

  snaps.forEach((snap) => {
    names[snap.id] = snap.exists ? snap.data().firstName || "" : "";
  });

  return names;
}

async function buildChats(uid, chatDocs) {
  const sorted = chatDocs
    .map((doc) => ({ doc, data: doc.data() }))
    .filter((item) => Array.isArray(item.data.participants))
    .sort((a, b) => toMillis(b.data.updatedAt) - toMillis(a.data.updatedAt))
    .slice(0, MAX_CHATS);

  // گفتگوهای قدیمی‌تر آخرین پیام رو توی سند خودشون ندارن؛ از خود پیام‌ها خونده می‌شه
  const items = await Promise.all(
    sorted.map(async ({ doc, data }) => {
      let lastText = typeof data.lastText === "string" ? data.lastText : "";
      let lastSenderId =
        typeof data.lastSenderId === "string" ? data.lastSenderId : "";

      if (!lastText) {
        const last = await doc.ref
          .collection("messages")
          .orderBy("createdAt", "desc")
          .limit(1)
          .get();

        if (!last.empty) {
          const message = last.docs[0].data();

          lastText = String(message.text || "").slice(0, SNIPPET_LENGTH);
          lastSenderId = message.senderId || "";
        }
      }

      const atMs = toMillis(data.updatedAt);
      const readAtMs = toMillis(data.reads && data.reads[uid]);

      return {
        otherUid: data.participants.find((id) => id !== uid) || "",
        lastText,
        lastSenderIsMe: lastSenderId === uid,
        // آخرین پیام از طرف مقابل بوده و من هنوز گفتگو رو بعدش باز نکردم
        unread: Boolean(lastSenderId) && lastSenderId !== uid && readAtMs < atMs,
        atMs
      };
    })
  );

  // گفتگوهای خالی (فقط باز شده، پیامی نیست) نشون داده نمی‌شن
  const withMessages = items.filter((item) => item.otherUid && item.lastText);

  const names = await loadNames(withMessages.map((item) => item.otherUid));

  return withMessages.map((item) => ({
    userId: item.otherUid,
    firstName: names[item.otherUid] || "کاربر",
    lastText: item.lastText,
    lastSenderIsMe: item.lastSenderIsMe,
    unread: item.unread,
    atMs: item.atMs
  }));
}

function chatQuery(uid) {
  return adminDb
    .collection("chats")
    .where("participants", "array-contains", uid)
    .limit(50);
}

async function buildChallenges(uid, senderDocs, receiverDocs) {
  const all = [
    ...senderDocs.map((doc) => ({ doc, role: "sender" })),
    ...receiverDocs.map((doc) => ({ doc, role: "receiver" }))
  ].map(({ doc, role }) => {
    const data = doc.data();
    const isSender = role === "sender";

    const mine = (isSender ? data.player1Progress : data.player2Progress) || {};
    const theirs = (isSender ? data.player2Progress : data.player1Progress) || {};

    return {
      challengeId: doc.id,
      role,
      status: typeof data.status === "string" ? data.status : "pending",
      opponentUid: isSender ? data.player2 : data.player1,
      myFinished: mine.completed === true || mine.stopped === true,
      opponentFinished: theirs.completed === true || theirs.stopped === true,
      atMs: toMillis(data.updatedAt) || toMillis(data.createdAt)
    };
  });

  // دعوت‌هایی که منتظر جواب منن اول میان، بعد جدیدترین‌ها
  const needsMe = (item) => item.role === "receiver" && item.status === "pending";

  all.sort((a, b) => {
    if (needsMe(a) !== needsMe(b)) return needsMe(a) ? -1 : 1;

    return b.atMs - a.atMs;
  });

  const limited = all.slice(0, MAX_CHALLENGES);

  const names = await loadNames(limited.map((item) => item.opponentUid));

  return limited.map((item) => ({
    challengeId: item.challengeId,
    role: item.role,
    status: item.status,
    opponent: {
      id: item.opponentUid,
      firstName: names[item.opponentUid] || "بازیکن"
    },
    myFinished: item.myFinished,
    opponentFinished: item.opponentFinished,
    atMs: item.atMs
  }));
}

export async function handleDashboard(req, res) {
  res.setHeader("Cache-Control", "no-store");

  if (req.method !== "GET") {
    return res.status(405).json({
      success: false,
      message: "متد درخواست مجاز نیست."
    });
  }

  try {
    const uid = requireUid(req, res);

    if (!uid) return;

    // مسیر سبک: فقط تاریخچه‌ی چت (برای به‌روزرسانی دوره‌ای صفحه‌ی اصلی)
    if (req.query && req.query.part === "chats") {
      const chatOnly = await chatQuery(uid).get();

      return res.status(200).json({
        success: true,
        chats: await buildChats(uid, chatOnly.docs)
      });
    }

    const [userSnap, chatSnap, senderSnap, receiverSnap, inviteSnap] =
      await Promise.all([
        adminDb.collection("users").doc(uid).get(),
        chatQuery(uid).get(),
        adminDb.collection("challenges").where("player1", "==", uid).limit(30).get(),
        adminDb.collection("challenges").where("player2", "==", uid).limit(30).get(),
        adminDb
          .collection("inviteEvents")
          .where("inviterUid", "==", uid)
          .limit(100)
          .get()
      ]);

    if (!userSnap.exists) {
      return res.status(404).json({
        success: false,
        message: "اطلاعات حساب کاربری پیدا نشد."
      });
    }

    const user = userSnap.data();

    const lastInviteVisitMs = inviteSnap.docs.reduce(
      (latest, doc) => Math.max(latest, toMillis(doc.data().createdAt)),
      0
    );

    const [chats, challenges] = await Promise.all([
      buildChats(uid, chatSnap.docs),
      buildChallenges(uid, senderSnap.docs, receiverSnap.docs)
    ]);

    return res.status(200).json({
      success: true,

      chats,

      quizzes: {
        taste: {
          done: user.preferencesCompleted === true,
          atMs: toMillis(user.preferencesUpdatedAt)
        },
        profile: {
          done: user.profileCompleted === true,
          atMs: toMillis(user.profileUpdatedAt)
        },
        game: {
          progress: Number(user.inviteProfileProgress) || 0,
          score: Number(user.inviteScore) || 0,
          atMs: toMillis(user.inviteUpdatedAt)
        },
        inviteLink: {
          visits: inviteSnap.size,
          lastAtMs: lastInviteVisitMs
        }
      },

      challenges
    });
  } catch (error) {
    console.error("Dashboard error:", error);

    return res.status(500).json({
      success: false,
      message: "دریافت اطلاعات صفحه‌ی اصلی انجام نشد."
    });
  }
      }
