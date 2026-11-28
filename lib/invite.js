import { adminDb } from "./firebaseAdmin.js";
import { FieldValue } from "firebase-admin/firestore";
import { requireUid } from "./session.js";
import { isBlocked, recordAttempt } from "./rateLimit.js";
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
