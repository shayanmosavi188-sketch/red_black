const ALL_FEATURE_CODES = Array.from(
  { length: 54 },
  (_, index) => `T${String(index + 1).padStart(2, "0")}`
);

// استخراج کدهای یکتای یک پروفایل
export function extractFeatureCodes(profileDetails = []) {
  const codes = new Set();

  for (const item of profileDetails) {
    if (
      item.category === "type" &&
      typeof item.code === "string" &&
      ALL_FEATURE_CODES.includes(item.code)
    ) {
      codes.add(item.code);
    }
  }

  return codes;
}

// استخراج ویژگی‌های مشترک دو کاربر
export function getSharedFeatures(profileA = [], profileB = []) {
  const featuresA = extractFeatureCodes(profileA);
  const featuresB = extractFeatureCodes(profileB);

  return [...featuresA].filter(code => featuresB.has(code));
}

// محاسبه امتیاز تطابق بر اساس جدول وزن‌ها
export function calculateMatchScore(
  profileA = [],
  profileB = [],
  rankingWeights = {}
) {
  const sharedFeatures = getSharedFeatures(profileA, profileB);

  let score = 0;

  for (const code of sharedFeatures) {
    score += Number(rankingWeights[code] || 0);
  }

  return {
    score,
    sharedFeatures
  };
}

