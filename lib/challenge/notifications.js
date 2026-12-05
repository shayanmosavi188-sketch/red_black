import { adminDb } from "../firebaseAdmin.js";
import { FieldValue } from "firebase-admin/firestore";
import { requireUid } from "../session.js";

// GET  /api/challenge/notifications
//   → پاسخ دعوت‌هایی که من فرستادم (قبول / رد) + تعداد کسانی که با لینک دعوتم وارد بازی شدن
// POST /api/challenge/notifications
//   { kind: "challenge", challengeId }  → بستن اعلان یک چالش
//   { kind: "invite" }                  → دیده‌شدن اعلان‌های لینک دعوت

const MAX_ITEMS = 20;

function toMillis(value) {
  return value && typeof value.toMillis === "function" ? value.toMillis() : 0;
}

async function listNotifications(uid, res) {
  const challenges = adminDb.collection("challenges");

  const [acceptedSnap, rejectedSnap, inviteSnap] = await Promise.all([
    challenges
      .where("player1", "==", uid)
      .where("status", "==", "accepted")
      .limit(MAX_ITEMS)
      .get(),
    challenges
      .where("player1", "==", uid)
      .where("status", "==", "rejected")
      .limit(MAX_ITEMS)
      .get(),
    adminDb
      .collection("inviteEvents")
      .where("inviterUid", "==", uid)
      .where("seen", "==", false)
      .limit(50)
      .get()
  ]);

  const docs = [...acceptedSnap.docs, ...rejectedSnap.docs].filter((doc) => {
    const data = doc.data();

    if (data.senderDismissed === true) return false;

    // اگه مسیر خودم تو چالش تموم شده، دیگه لازم نیست دعوت به ورود نشون بدیم
    const mine = data.player1Progress || {};

    if (data.status === "accepted" && (mine.completed || mine.stopped)) {
      return false;
    }

    return true;
  });

  // اسم طرف مقابل
  const opponentIds = [...new Set(docs.map((doc) => doc.data().player2))].filter(
    (id) => typeof id === "string" && id
  );

  const opponentSnaps = await Promise.all(
    opponentIds.map((id) => adminDb.collection("users").doc(id).get())
  );

  const names = {};

  opponentSnaps.forEach((snap) => {
    names[snap.id] = snap.exists ? snap.data().firstName || "" : "";
  });

  const items = docs
    .map((doc) => {
      const data = doc.data();

      return {
        challengeId: doc.id,
        status: data.status,
        opponentName: names[data.player2] || "بازیکن دوم",
        respondedAtMs: toMillis(data.respondedAt)
      };
    })
    .sort((a, b) => b.respondedAtMs - a.respondedAtMs);

  return res.status(200).json({
    success: true,
    challenges: items,
    inviteVisits: inviteSnap.size
  });
}

async function dismiss(req, res, uid) {
  const { kind, challengeId } = req.body || {};

  if (kind === "challenge") {
    if (typeof challengeId !== "string" || !challengeId.trim()) {
      return res.status(400).json({
        success: false,
        message: "شناسه چالش معتبر نیست."
      });
    }

    const ref = adminDb.collection("challenges").doc(challengeId);
    const snap = await ref.get();

    // فقط فرستنده‌ی دعوت می‌تونه اعلانش رو ببنده
    if (!snap.exists || snap.data().player1 !== uid) {
      return res.status(404).json({
        success: false,
        message: "چالش پیدا نشد."
      });
    }

    await ref.update({
      senderDismissed: true,
      updatedAt: FieldValue.serverTimestamp()
    });

    return res.status(200).json({ success: true });
  }

  if (kind === "invite") {
    const snap = await adminDb
      .collection("inviteEvents")
      .where("inviterUid", "==", uid)
      .where("seen", "==", false)
      .limit(100)
      .get();

    if (!snap.empty) {
      const batch = adminDb.batch();

      snap.docs.forEach((doc) => batch.update(doc.ref, { seen: true }));

      await batch.commit();
    }

    return res.status(200).json({ success: true });
  }

  return res.status(400).json({
    success: false,
    message: "نوع اعلان معتبر نیست."
  });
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
    const uid = requireUid(req, res);

    if (!uid) return;

    return req.method === "GET"
      ? await listNotifications(uid, res)
      : await dismiss(req, res, uid);
  } catch (error) {
    console.error("Notifications error:", error);

    return res.status(500).json({
      success: false,
      message: "دریافت اعلان‌ها انجام نشد."
    });
  }
  }
