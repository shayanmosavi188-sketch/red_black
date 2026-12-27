import { adminDb } from "./firebaseAdmin.js";
import { FieldValue } from "firebase-admin/firestore";
import { requireUid } from "./session.js";
import { isBlocked, recordAttempt } from "./rateLimit.js";

const list = value => (Array.isArray(value) ? value.filter(x => typeof x === "string") : []);

function ownItems(data) {
  const p = data.myProfile || {};
  return {
    personality: list(p.personality),
    style: list(p.style),
    interests: list(p.interests),
    redFlags: list(data.myRedFlags)
  };
}

// GET ?action=card&id=…  کارت عمومی  |  GET ?action=card  گزینه‌های خودم  |  POST ساخت کارت
export async function handleInviteCard(req, res) {
  res.setHeader("Cache-Control", "no-store");
  const fail = (code, message) => res.status(code).json({ success: false, message });

  try {
    const id = String(req.query.id || "");

    if (req.method === "GET" && id) {
      if (!/^[A-Za-z0-9]{20}$/.test(id)) return fail(400, "لینک معتبر نیست.");
      const card = await adminDb.collection("inviteCards").doc(id).get();
      if (!card.exists) return fail(404, "این دعوت‌نامه پیدا نشد.");
      const { name, ref, level, bio } = card.data();
      return res.status(200).json({ success: true, name, ref, level, bio });
    }

    const uid = requireUid(req, res);
    if (!uid) return;

    const user = (await adminDb.collection("users").doc(uid).get()).data();
    if (!user) return fail(404, "حساب پیدا نشد.");
    const items = ownItems(user);

    if (req.method === "GET") return res.status(200).json({ success: true, items });
    if (req.method !== "POST") return fail(405, "متد مجاز نیست.");

    if (await isBlocked(`card_${uid}`, 10, 60000)) return fail(429, "چند لحظه صبر کن.");
    await recordAttempt(`card_${uid}`, 60000);

    const level = Number(req.body?.level);
    if (![1, 2, 3, 4].includes(level) || !user.userId) return fail(400, "اطلاعات معتبر نیست.");

    // فقط مواردی که واقعاً مال خود کاربرند
    const bio = {};
    for (const [key, values] of Object.entries(items)) {
      const picked = list(req.body?.bio?.[key]);
      bio[key] = values.filter(v => picked.includes(v)).slice(0, 8);
    }

    const card = await adminDb.collection("inviteCards").add({
      uid, level, bio,
      ref: String(user.userId).toLowerCase(),
      name: user.firstName || "",
      createdAt: FieldValue.serverTimestamp()
    });

    return res.status(200).json({ success: true, id: card.id });
  } catch (error) {
    console.error("Invite card error:", error);
    return fail(500, "عملیات انجام نشد.");
  }
}

const esc = v => String(v).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const LEVEL_NAMES = { 1: "آشنایی اول", 2: "دوستانه", 3: "صمیمی", 4: "خیلی صمیمی" };

// صفحه‌ی پیش‌نمایش برای تلگرام و واتساپ (مسیر /i/:id)
export async function handleInviteCardPage(req, res) {
  const id = String(req.query.id || "");
  let card = null;

  try {
    if (/^[A-Za-z0-9]{20}$/.test(id)) {
      card = (await adminDb.collection("inviteCards").doc(id).get()).data();
    }
  } catch (error) {
    console.error("Invite card page error:", error);
  }

  const origin = `https://${req.headers.host}`;
  const target = card ? `/invite-card.html?id=${id}` : "/";
  const title = card ? `${card.name} تو رو به بازی ردبلک دعوت کرده` : "Red Black";
  const bio = card?.bio || {};
  const lines = [];

  if (card) lines.push(`🎮 سطح: ${LEVEL_NAMES[card.level]}`);
  const traits = [...(bio.personality || []), ...(bio.style || []), ...(bio.interests || [])];
  if (traits.length) lines.push(`✨ ${traits.slice(0, 5).join("، ")}`);
  if (bio.redFlags?.length) lines.push(`🚩 ${bio.redFlags.slice(0, 3).join("، ")}`);

  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  return res.status(card ? 200 : 404).send(`<!DOCTYPE html>
<html lang="fa" dir="rtl">
<head>
<meta charset="UTF-8">
<title>${esc(title)}</title>
<meta property="og:type" content="website">
<meta property="og:site_name" content="Red Black">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(lines.join("\n"))}">
<meta property="og:image" content="${esc(origin)}/invite-poster-v3.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
</head>
<body>
<a href="${target}">باز کردن دعوت‌نامه</a>
<script>location.replace(${JSON.stringify(target)});</script>
</body>
</html>`);
}
