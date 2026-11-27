import { verifySessionToken } from "./session.js";

// ==============================
// موقت: adminAuth.verifyIdToken علاوه بر توکن فایربیس، توکن نشست خودمون رو هم می‌شناسه.
// اینجوری توابعی که هنوز با Authorization: Bearer کار می‌کنن (چالش، matching، چت ...)
// بدون تغییر، با کوکی نشست هم کار می‌کنن.
// بعد از مهاجرت همه‌ی توابع به requireUid، این فایل حذف می‌شه.
// ==============================

export function withSessionSupport(realAuth) {
  return new Proxy(realAuth, {
    get(target, prop) {
      if (prop === "verifyIdToken") {
        return async (token, ...rest) => {
          const session = verifySessionToken(token);

          if (session) {
            return { uid: session.uid };
          }

          return target.verifyIdToken(token, ...rest);
        };
      }

      const value = Reflect.get(target, prop, target);

      return typeof value === "function" ? value.bind(target) : value;
    }
  });
}
