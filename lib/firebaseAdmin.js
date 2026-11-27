import {
  initializeApp,
  cert,
  getApps
} from "firebase-admin/app";

import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";
import { withSessionSupport } from "./sessionAuth.js";

const serviceAccountJson = process.env.FIREBASE_SERVICE_ACCOUNT;

if (!serviceAccountJson) {
  throw new Error(
    "FIREBASE_SERVICE_ACCOUNT environment variable is missing."
  );
}

let serviceAccount;

try {
  serviceAccount = JSON.parse(serviceAccountJson);
} catch {
  throw new Error(
    "FIREBASE_SERVICE_ACCOUNT contains invalid JSON."
  );
}

const app = getApps().length > 0
  ? getApps()[0]
  : initializeApp({
      credential: cert(serviceAccount)
    });

// موقت: verifyIdToken توکن نشست خودمون رو هم می‌شناسه (lib/sessionAuth.js)
export const adminAuth = withSessionSupport(getAuth(app));
export const adminDb = getFirestore(app);
