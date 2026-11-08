import { adminAuth, adminDb } from "../../lib/firebaseAdmin.js";
import { FieldValue } from "firebase-admin/firestore";

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({
      success: false,
      message: "متد درخواست مجاز نیست."
    });
  }

  try {
    // بررسی توکن کاربر
    const authorization = req.headers.authorization || "";

    if (!authorization.startsWith("Bearer ")) {
      return res.status(401).json({
        success: false,
        message: "ابتدا وارد حساب کاربری شوید."
      });
    }

    const idToken = authorization.slice(7);
    const decodedToken = await adminAuth.verifyIdToken(idToken);

    const currentUid = decodedToken.uid;
    const { opponentUid } = req.body || {};

    // اعتبارسنجی شناسه بازیکن دوم
    if (
      typeof opponentUid !== "string" ||
      !opponentUid.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "بازیکن دوم معتبر نیست."
      });
    }

    if (currentUid === opponentUid) {
      return res.status(400).json({
        success: false,
        message: "نمی‌تونی خودت رو دعوت کنی!"
      });
    }

    // بررسی وجود هر دو بازیکن
    const [player1, player2] = await Promise.all([
      adminDb.collection("users").doc(currentUid).get(),
      adminDb.collection("users").doc(opponentUid).get()
    ]);

    if (!player1.exists || !player2.exists) {
      return res.status(404).json({
        success: false,
        message: "اطلاعات یکی از بازیکنان پیدا نشد."
      });
    }

    // جلوگیری از دعوت تکراری در حالت انتظار
    const existingChallenge = await adminDb
      .collection("challenges")
      .where("player1", "==", currentUid)
      .where("player2", "==", opponentUid)
      .where("status", "==", "pending")
      .limit(1)
      .get();

    if (!existingChallenge.empty) {
      return res.status(200).json({
        success: true,
        challengeId: existingChallenge.docs[0].id,
        message: "دعوت قبلی هنوز منتظر پاسخ است."
      });
    }

    // ایجاد اتاق جدید
    const challengeRef = adminDb
      .collection("challenges")
      .doc();

    await challengeRef.set({
      player1: currentUid,
      player2: opponentUid,

      status: "pending",

      currentStage: 1,
      currentQuestion: 0,

      answers: {},

      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp()
    });

    return res.status(201).json({
      success: true,
      challengeId: challengeRef.id,
      message: "دعوت چالش با موفقیت ارسال شد!"
    });

  } catch (error) {
    console.error("Create challenge error:", error);

    return res.status(500).json({
      success: false,
      message: "ساخت اتاق چالش انجام نشد."
    });
  }
}
