import { adminDb } from "./firebaseAdmin.js";
import { FieldValue } from "firebase-admin/firestore";
import { requireUid, getSessionUid } from "./session.js";
import { isBlocked, recordAttempt, getClientKey } from "./rateLimit.js";
import { buildInviteAnswers, summarizeInviteAnswers, mergeByLevel, inLevel } from "./inviteAnswers.js";
import { getInviteQuestion } from "../point-invit.js";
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

    const merged = mergeByLevel(
      buildInviteAnswers(snapshot.data().inviteAnswers || []) || [],
      answers
    );
    const summary = summarizeInviteAnswers(merged);

    await userRef.update({
      inviteAnswers: merged,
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

// GET /api/profile?action=invite_result&ref=<شناسه‌ی کسی که لینک رو فرستاده>
// مقایسه‌ی جواب‌های بازی من با جواب‌های اون: شباهت‌ها، تفاوت‌ها و درصد تخمینی

export async function handleInviteResult(req, res) {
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

    const ref = String(req.query.ref || "").toLowerCase();

    if (!VISIT_REF_PATTERN.test(ref)) {
      return res.status(400).json({
        success: false,
        message: "لینک دعوت معتبر نیست."
      });
    }

    const idSnapshot = await adminDb.collection("userIds").doc(ref).get();

    if (!idSnapshot.exists) {
      return res.status(404).json({
        success: false,
        message: "کسی که لینک رو فرستاده پیدا نشد."
      });
    }

    const inviterUid = idSnapshot.data().uid;

    if (inviterUid === uid) {
      return res.status(200).json({ success: true, self: true });
    }

    const [mineSnapshot, inviterSnapshot] = await Promise.all([
      adminDb.collection("users").doc(uid).get(),
      adminDb.collection("users").doc(inviterUid).get()
    ]);

    if (!inviterSnapshot.exists) {
      return res.status(404).json({
        success: false,
        message: "کسی که لینک رو فرستاده پیدا نشد."
      });
    }

    const inviter = inviterSnapshot.data();

    const mineAnswers =
      buildInviteAnswers(
        mineSnapshot.exists ? mineSnapshot.data().inviteAnswers : []
      ) || [];

    const inviterAnswers = buildInviteAnswers(inviter.inviteAnswers) || [];

    const inviterByQuestion = new Map(
      inviterAnswers.map((item) => [item.questionId, item])
    );

    const similar = [];
    const different = [];

    mineAnswers.filter((a) => inLevel(a, String(req.query.level || ""))).forEach((mine) => {
      const theirs = inviterByQuestion.get(mine.questionId);

      if (!theirs) return;

      const question = getInviteQuestion(mine.questionId);
      const title = question ? question.title : "";

      if (theirs.optionId === mine.optionId) {
        similar.push({ title, answer: mine.optionText });
      } else {
        different.push({
          title,
          mine: mine.optionText,
          theirs: theirs.optionText
        });
      }
    });

    const comparable = similar.length + different.length;

    return res.status(200).json({
      success: true,
      percent:
        comparable > 0 ? Math.round((similar.length / comparable) * 100) : null,
      similar,
      different,
      comparable,
      inviter: {
        id: inviterUid,
        firstName: inviter.firstName || ""
      }
    });
  } catch (error) {
    console.error("Invite result error:", error);

    return res.status(500).json({
      success: false,
      message: "دریافت نتیجه انجام نشد."
    });
  }
        }
