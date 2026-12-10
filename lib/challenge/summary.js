import { adminDb } from "../firebaseAdmin.js";
import { requireUid } from "../session.js";

// GET /api/challenge/summary?challengeId=...
// نتیجه‌ی نهایی چالش: شباهت‌ها، تفاوت‌ها و درصد تخمینی موفقیت رابطه

const STAGES = 4;
const QUESTIONS_PER_STAGE = 5; // ۴ سؤال معمولی + ۱ سؤال تصمیم

// گزینه‌های آماده‌ی سؤال‌ها (گزینه‌ی چهارم «جواب خودم رو می‌نویسم» متن آزاده و مقایسه نمی‌شه)
const PREDEFINED_ANSWERS = [
  "کاملاً موافقم.",
  "اول درباره‌اش صحبت می‌کنم.",
  "بستگی به شرایط داره."
];

const ANSWER_WEIGHT = 0.7; // وزن شباهت جواب‌ها
const CONTINUE_WEIGHT = 0.3; // وزن تمایل مشترک به ادامه

function isPredefined(value) {
  return typeof value === "string" && PREDEFINED_ANSWERS.includes(value);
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

    const challengeId = req.query.challengeId;

    if (typeof challengeId !== "string" || !challengeId.trim()) {
      return res.status(400).json({
        success: false,
        message: "شناسه چالش معتبر نیست."
      });
    }

    const snapshot = await adminDb.collection("challenges").doc(challengeId).get();

    if (!snapshot.exists) {
      return res.status(404).json({
        success: false,
        message: "چالش پیدا نشد."
      });
    }

    const challenge = snapshot.data();

    const isPlayer1 = challenge.player1 === uid;
    const isPlayer2 = challenge.player2 === uid;

    if (!isPlayer1 && !isPlayer2) {
      return res.status(403).json({
        success: false,
        message: "اجازه دسترسی نداری."
      });
    }

    // تا وقتی هر دو نفر تموم نکردن، جواب‌های همدیگه دیده نمی‌شه
    if (challenge.status !== "completed") {
      return res.status(409).json({
        success: false,
        message: "نتیجه‌ی چالش هنوز آماده نیست."
      });
    }

    const mine =
      (isPlayer1 ? challenge.player1Progress : challenge.player2Progress)
        ?.answers || {};

    const theirs =
      (isPlayer1 ? challenge.player2Progress : challenge.player1Progress)
        ?.answers || {};

    const similar = [];
    const different = [];

    for (let stage = 0; stage < STAGES; stage++) {
      // چهار سؤال معمولی هر مرحله (سؤال پنجم تصمیم پایان مرحله‌ست)
      for (let index = 0; index < QUESTIONS_PER_STAGE - 1; index++) {
        const number = stage * QUESTIONS_PER_STAGE + index;

        const myAnswer = mine[number]?.answer;
        const theirAnswer = theirs[number]?.answer;

        // فقط وقتی هر دو یکی از گزینه‌های آماده رو انتخاب کرده باشن
        if (!isPredefined(myAnswer) || !isPredefined(theirAnswer)) continue;

        if (myAnswer === theirAnswer) {
          similar.push({ question: number, answer: myAnswer });
        } else {
          different.push({
            question: number,
            mine: myAnswer,
            theirs: theirAnswer
          });
        }
      }
    }

    // مرحله‌هایی که هر دو نفر گفتن «بریم مرحله بعد»
    let continuedTogether = 0;

    for (let stage = 0; stage < STAGES; stage++) {
      const number = stage * QUESTIONS_PER_STAGE + (QUESTIONS_PER_STAGE - 1);

      if (
        mine[number]?.decision === "yes" &&
        theirs[number]?.decision === "yes"
      ) {
        continuedTogether++;
      }
    }

    const comparable = similar.length + different.length;
    const continueRate = continuedTogether / STAGES;

    const percent =
      comparable > 0
        ? Math.round(
            ANSWER_WEIGHT * (similar.length / comparable) * 100 +
              CONTINUE_WEIGHT * continueRate * 100
          )
        : Math.round(continueRate * 100);

    const opponentUid = isPlayer1 ? challenge.player2 : challenge.player1;
    const opponentSnapshot = await adminDb
      .collection("users")
      .doc(opponentUid)
      .get();

    const opponent = opponentSnapshot.exists ? opponentSnapshot.data() : {};

    return res.status(200).json({
      success: true,
      percent,
      similar,
      different,
      comparable,
      continuedTogether,
      totalStages: STAGES,
      opponent: {
        id: opponentUid,
        firstName: opponent.firstName || "",
        lastName: opponent.lastName || ""
      }
    });
  } catch (error) {
    console.error("Challenge summary error:", error);

    return res.status(500).json({
      success: false,
      message: "دریافت نتیجه‌ی نهایی انجام نشد."
    });
  }
            }
