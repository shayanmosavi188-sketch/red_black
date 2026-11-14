
import { adminAuth, adminDb } from "../../lib/firebaseAdmin.js";
import { getSimilarityCode } from "../../lib/similarityCodes.js";

const ALL_FEATURE_CODES = Array.from(
  { length: 54 },
  (_, index) => `T${String(index + 1).padStart(2, "0")}`
);

const BATCH_SIZE = 400;

// محاسبه رتبه و وزن ویژگی‌ها

function calculateRanking(positiveCounts, negativeCounts) {
  const features = ALL_FEATURE_CODES.map(code => {
    const positive = Number(positiveCounts[code] || 0);
    const negative = Number(negativeCounts[code] || 0);

    return {
      code,
      positive,
      negative,
      score: positive - negative,
      rank: null,
      weight: 0
    };
  });

  // ویژگی‌های دارای امتیاز مثبت
  const positiveFeatures = features
    .filter(feature => feature.score > 0)
    .sort((a, b) => b.score - a.score);

  // ویژگی‌های دارای امتیاز منفی
  const negativeFeatures = features
    .filter(feature => feature.score < 0)
    .sort((a, b) => a.score - b.score);

  function assignWeights(list, sign) {
    let previousScore = null;
    let previousRank = 0;

    list.forEach((feature, index) => {
      if (feature.score !== previousScore) {
        previousRank = index + 1;
        previousScore = feature.score;
      }

      feature.rank = previousRank;

      let weight = 0;

      if (previousRank <= 3) {
        weight = 40;
      } else if (previousRank <= 8) {
        weight = 30;
      } else if (previousRank <= 16) {
        weight = 20;
      }

      feature.weight = weight * sign;
    });
  }

  assignWeights(positiveFeatures, 1);
  assignWeights(negativeFeatures, -1);

  const weights = {};

  features.forEach(feature => {
    weights[feature.code] = feature.weight;
  });

  return {
    features,
    weights
  };
}


// استخراج کدهای یکتای ویژگی‌های type
function extractCodes(data) {
  const preferences = data.preferenceDetails || {};

  const items = Array.isArray(preferences.type)
    ? preferences.type
    : [];

  const codes = new Set();

  for (const item of items) {
    const code = getSimilarityCode(
      "type",
      item.questionId,
      item.optionId
    );

    if (code && ALL_FEATURE_CODES.includes(code)) {
      codes.add(code);
    }
  }

  return [...codes];
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({
      success: false,
      message: "متد درخواست مجاز نیست."
    });
  }

  try {
    const authorization = req.headers.authorization || "";

    if (!authorization.startsWith("Bearer ")) {
      return res.status(401).json({
        success: false,
        message: "ابتدا وارد حساب کاربری شوید."
      });
    }

    const decoded = await adminAuth.verifyIdToken(
      authorization.slice(7)
    );

    const actorId = decoded.uid;
    const { targetId, decision } = req.body || {};

    if (
      typeof targetId !== "string" ||
      !targetId ||
      targetId === actorId
    ) {
      return res.status(400).json({
        success: false,
        message: "شناسه کاربر مقصد معتبر نیست."
      });
    }

    if (!["accept", "reject"].includes(decision)) {
      return res.status(400).json({
        success: false,
        message: "نوع تصمیم معتبر نیست."
      });
    }

    const actorRef = adminDb.collection("users").doc(actorId);
    const targetRef = adminDb.collection("users").doc(targetId);

    const eventRef = adminDb.collection("matchingEvents").doc();

    const statsRef = adminDb
      .collection("matchingConfig")
      .doc("stats");

    const rankingRef = adminDb
      .collection("matchingConfig")
      .doc("ranking");

    const result = await adminDb.runTransaction(async transaction => {
      // تمام خواندن‌ها قبل از نوشتن انجام می‌شوند
      const [actorSnap, targetSnap, statsSnap, rankingSnap] =
        await Promise.all([
          transaction.get(actorRef),
          transaction.get(targetRef),
          transaction.get(statsRef),
          transaction.get(rankingRef)
        ]);

      if (!actorSnap.exists || !targetSnap.exists) {
        throw new Error("PROFILE_NOT_FOUND");
      }

      const actorData = actorSnap.data();
      const targetData = targetSnap.data();

      const sharedFeatures = extractCodes(actorData).filter(
        code => extractCodes(targetData).includes(code)
      );

      const stats = statsSnap.exists
        ? statsSnap.data()
        : {};

      const positiveCounts = {
        ...(stats.positiveCounts || {})
      };

      const negativeCounts = {
        ...(stats.negativeCounts || {})
      };

      const totalEvents = Number(stats.totalEvents || 0) + 1;
      const eventsSinceUpdate =
        Number(stats.eventsSinceUpdate || 0) + 1;

      for (const code of sharedFeatures) {
        if (decision === "accept") {
          positiveCounts[code] =
            Number(positiveCounts[code] || 0) + 1;
        } else {
          negativeCounts[code] =
            Number(negativeCounts[code] || 0) + 1;
        }
      }

      let updatedRanking = false;
      let nextEventsSinceUpdate = eventsSinceUpdate;

      if (eventsSinceUpdate >= BATCH_SIZE) {
        const ranking = calculateRanking(
          positiveCounts,
          negativeCounts
        );

        transaction.set(rankingRef, {
          weights: ranking.weights,
          features: ranking.features,
          totalEvents,
          updatedAt: new Date()
        });

        updatedRanking = true;
        nextEventsSinceUpdate = 0;
      }

      transaction.set(statsRef, {
        positiveCounts,
        negativeCounts,
        totalEvents,
        eventsSinceUpdate: nextEventsSinceUpdate,
        updatedAt: new Date()
      });

      transaction.set(eventRef, {
        actorId,
        targetId,
        decision,
        sharedFeatures,
        createdAt: new Date()
      });

      return {
        sharedCount: sharedFeatures.length,
        totalEvents,
        eventsSinceUpdate: nextEventsSinceUpdate,
        updatedRanking
      };
    });

    return res.status(200).json({
      success: true,
      message: "تصمیم با موفقیت ثبت شد.",
      eventId: eventRef.id,
      ...result
    });

  } catch (error) {
    console.error("Matching event error:", error);

    if (error.message === "PROFILE_NOT_FOUND") {
      return res.status(404).json({
        success: false,
        message: "پروفایل یکی از کاربران پیدا نشد."
      });
    }

    return res.status(500).json({
      success: false,
      message: "ثبت تصمیم انجام نشد."
    });
  }
}
