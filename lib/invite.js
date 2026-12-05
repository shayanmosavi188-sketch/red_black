import { adminDb } from "./firebaseAdmin.js";
import { FieldValue } from "firebase-admin/firestore";
import { requireUid, getSessionUid } from "./session.js";
import { isBlocked, recordAttempt, getClientKey } from "./rateLimit.js";
import { buildInviteAnswers, summarizeInviteAnswers } from "./inviteAnswers.js";

// GET  /api/profile?action=invite  → پاسخ‌های ذخیره‌شده‌ی بازی دعوتی
// POST /api/profile?action=invite  → ذخیره‌ی پاسخ‌ها  { answers: [{ questionId, optionId }] }

const WINDOW_MS = 60 * 1000;
const MAX_SAVES_PER_WINDOW = 60;

export async function handleInvite(req, res) {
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

    const userRef = adminDb.collection("users").doc(uid);
    const snapshot = await userRef.get();

    if (!snapshot.exists) {
      return res.status(404).json({
        success: false,
        message: "اطلاعات حساب کاربری پیدا نشد."
      });
    }

    if (req.method === "GET") {
      // داده‌ی ذخیره‌شده هم دوباره با جدول سؤال‌ها تطبیق داده می‌شه
      const stored = Array.isArray(snapshot.data().inviteAnswers)
        ? snapshot.data().inviteAnswers
        : [];

      const answers = buildInviteAnswers(stored) || [];

      return res.status(200).json({
        success: true,
        answers: answers.map((item) => ({
          questionId: item.questionId,
          optionId: item.optionId
        })),
        ...summarizeInviteAnswers(answers)
      });
    }

    const saveKey = `invite_save_${uid}`;

    if (await isBlocked(saveKey, MAX_SAVES_PER_WINDOW, WINDOW_MS)) {
      return res.status(429).json({
        success: false,
        message: "درخواست‌ها زیاد بود. چند لحظه صبر کن."
      });
    }

    await recordAttempt(saveKey, WINDOW_MS);

    const answers = buildInviteAnswers(req.body?.answers);

    if (!answers) {
      return res.status(400).json({
        success: false,
        message: "پاسخ‌های ارسالی معتبر نیستند."
      });
    }

    const summary = summarizeInviteAnswers(answers);

    await userRef.update({
      inviteAnswers: answers,
      inviteScore: summary.score,
      inviteProfileProgress: summary.progress,
      inviteUpdatedAt: FieldValue.serverTimestamp()
    });

    return res.status(200).json({
      success: true,
      message: "پاسخ‌ها ذخیره شدند.",
      ...summary
    });
  } catch (error) {
    console.error("Invite API error:", error);

    return res.status(500).json({
      success: false,
      message: "عملیات انجام نشد. دوباره تلاش کن."
    });
  }
}

// POST /api/profile?action=invite_visit  { ref }
// وقتی کسی لینک دعوت رو باز می‌کنه ثبت می‌شه تا فرستنده خبردار بشه.
// نیازی به ورود نداره؛ برای جلوگیری از اسپم، تعداد درخواست‌ها محدوده.

const VISIT_REF_PATTERN = /^[a-z0-9_]{3,30}$/;
const VISIT_WINDOW_MS = 30 * 60 * 1000;
const VISIT_TOTAL_WINDOW_MS = 60 * 60 * 1000;
const MAX_VISITS_PER_HOUR = 30;

export async function handleInviteVisit(req, res) {
  res.setHeader("Cache-Control", "no-store");

  if (req.method !== "POST") {
    return res.status(405).json({
      success: false,
      message: "متد درخواست مجاز نیست."
    });
  }

  try {
    const ref = String((req.body && req.body.ref) || "").toLowerCase();

    // جواب همیشه موفقه تا کسی نتونه با این مسیر شناسه‌ها رو حدس بزنه
    if (!VISIT_REF_PATTERN.test(ref)) {
      return res.status(200).json({ success: true });
    }

    const perVisitorKey = "invite_visit_" + ref + "_" + getClientKey(req);
    const totalKey = "invite_visit_total_" + ref;

    if (
      (await isBlocked(perVisitorKey, 1, VISIT_WINDOW_MS)) ||
      (await isBlocked(totalKey, MAX_VISITS_PER_HOUR, VISIT_TOTAL_WINDOW_MS))
    ) {
      return res.status(200).json({ success: true });
    }

    await Promise.all([
      recordAttempt(perVisitorKey, VISIT_WINDOW_MS),
      recordAttempt(totalKey, VISIT_TOTAL_WINDOW_MS)
    ]);

    const idSnapshot = await adminDb.collection("userIds").doc(ref).get();

    if (!idSnapshot.exists) {
      return res.status(200).json({ success: true });
    }

    const inviterUid = idSnapshot.data().uid;
    const visitorUid = getSessionUid(req);

    // باز کردن لینک خودت اعلان نمی‌سازه
    if (visitorUid && visitorUid === inviterUid) {
      return res.status(200).json({ success: true });
    }

    await adminDb.collection("inviteEvents").add({
      inviterUid,
      friendUid: visitorUid || null,
      seen: false,
      createdAt: FieldValue.serverTimestamp()
    });

    return res.status(200).json({ success: true });
  } catch (error) {
    console.error("Invite visit error:", error);

    return res.status(200).json({ success: true });
  }
        }
