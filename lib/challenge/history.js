import { adminDb } from "../firebaseAdmin.js";
import { requireUid } from "../session.js";

// GET /api/challenge/history
//   → challenges: همه‌ی چالش‌های من (فرستاده یا دریافتی) برای «تاریخچه چالش»
//   → requests:   دعوت‌های چالشِ منتظر پاسخِ من
//   → invites:    کسانی که با لینک دعوت من وارد آزمون/بازی شدن (برای «تاریخچه آزمون»)

const MAX_ITEMS = 30;

function toMillis(value) {
  return value && typeof value.toMillis === "function" ? value.toMillis() : 0;
}

async function loadNames(uids) {
  const ids = [...new Set(uids)].filter((id) => typeof id === "string" && id);

  const snaps = await Promise.all(
    ids.map((id) => adminDb.collection("users").doc(id).get())
  );

  const names = {};

  snaps.forEach((snap) => {
    names[snap.id] = snap.exists ? snap.data().firstName || "" : "";
  });

  return names;
}

export default async function handler(req, res) {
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

    const challengesRef = adminDb.collection("challenges");

    const [sentSnap, receivedSnap, inviteSnap] = await Promise.all([
      challengesRef.where("player1", "==", uid).limit(MAX_ITEMS).get(),
      challengesRef.where("player2", "==", uid).limit(MAX_ITEMS).get(),
      adminDb
        .collection("inviteEvents")
        .where("inviterUid", "==", uid)
        .limit(MAX_ITEMS)
        .get()
    ]);

    const challengeDocs = [...sentSnap.docs, ...receivedSnap.docs];

    const names = await loadNames([
      ...challengeDocs.flatMap((doc) => [
        doc.data().player1,
        doc.data().player2
      ]),
      ...inviteSnap.docs.map((doc) => doc.data().friendUid)
    ]);

    const all = challengeDocs
      .map((doc) => {
        const data = doc.data();
        const isSender = data.player1 === uid;
        const opponentUid = isSender ? data.player2 : data.player1;

        return {
          challengeId: doc.id,
          role: isSender ? "sender" : "receiver",
          status: data.status || "pending",
          opponentName: names[opponentUid] || "بازیکن",
          createdAtMs: toMillis(data.createdAt)
        };
      })
      .sort((a, b) => b.createdAtMs - a.createdAtMs);

    const requests = all.filter(
      (item) => item.role === "receiver" && item.status === "pending"
    );

    const challenges = all.filter(
      (item) => !(item.role === "receiver" && item.status === "pending")
    );

    const invites = inviteSnap.docs
      .map((doc) => {
        const data = doc.data();

        return {
          id: doc.id,
          friendName: data.friendUid ? names[data.friendUid] || "" : "",
          seen: data.seen === true,
          createdAtMs: toMillis(data.createdAt)
        };
      })
      .sort((a, b) => b.createdAtMs - a.createdAtMs);

    return res.status(200).json({
      success: true,
      requests,
      challenges,
      invites
    });
  } catch (error) {
    console.error("Challenge history error:", error);

    return res.status(500).json({
      success: false,
      message: "دریافت تاریخچه انجام نشد."
    });
  }
}
