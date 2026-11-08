
import { adminAuth, adminDb } from "../../lib/firebaseAdmin.js";

export default async function handler(req, res) {
  if (req.method !== "GET") {
    return res.status(405).json({
      success: false,
      message: "Method not allowed"
    });
  }

  try {
    const authorization = req.headers.authorization || "";

    if (!authorization.startsWith("Bearer ")) {
      return res.status(401).json({
        success: false,
        message: "احراز هویت انجام نشد."
      });
    }

    const decoded = await adminAuth.verifyIdToken(
      authorization.slice(7)
    );

    const currentUid = decoded.uid;
    const challengeId = req.query.challengeId;

    if (
      typeof challengeId !== "string" ||
      !challengeId.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "شناسه چالش معتبر نیست."
      });
    }

    const challengeRef = adminDb
      .collection("challenges")
      .doc(challengeId);

    const snapshot = await challengeRef.get();

    if (!snapshot.exists) {
      return res.status(404).json({
        success: false,
        message: "چالش پیدا نشد."
      });
    }

    const challenge = snapshot.data();

    if (
      challenge.player1 !== currentUid &&
      challenge.player2 !== currentUid
    ) {
      return res.status(403).json({
        success: false,
        message: "اجازه دسترسی نداری."
      });
    }

    if (challenge.status !== "accepted") {
      return res.status(409).json({
        success: false,
        message: "چالش هنوز شروع نشده."
      });
    }

    const stage = challenge.currentStage;
    const questionIndex = challenge.currentQuestion;
    const answerKey = `${stage}_${questionIndex}`;

    const answers = challenge.answers?.[answerKey] || {};

    const myAnswer = answers[currentUid] || null;

    const bothAnswered =
      Boolean(answers[challenge.player1]) &&
      Boolean(answers[challenge.player2]);

    if (!bothAnswered) {
      return res.status(200).json({
        success: true,
        bothAnswered: false,
        myAnswered: Boolean(myAnswer),
        stage,
        questionIndex
      });
    }

    const [player1Snapshot, player2Snapshot] =
      await Promise.all([
        adminDb.collection("users").doc(challenge.player1).get(),
        adminDb.collection("users").doc(challenge.player2).get()
      ]);

    const player1 = player1Snapshot.exists
      ? player1Snapshot.data()
      : {};

    const player2 = player2Snapshot.exists
      ? player2Snapshot.data()
      : {};

    return res.status(200).json({
      success: true,
      bothAnswered: true,
      stage,
      questionIndex,
      answers: {
        player1: {
          name: player1.firstName || "بازیکن اول",
          answer: answers[challenge.player1]
        },
        player2: {
          name: player2.firstName || "بازیکن دوم",
          answer: answers[challenge.player2]
        }
      }
    });

  } catch (error) {
    console.error("Challenge state error:", error);

    return res.status(500).json({
      success: false,
      message: "دریافت وضعیت چالش با مشکل مواجه شد."
    });
  }
}
