

    
import { adminAuth, adminDb } from "../lib/firebaseAdmin.js";
import bcrypt from "bcryptjs";
import { FieldValue } from "firebase-admin/firestore";

function normalizePhone(phone) {
  let value = String(phone || "").replace(/[\s()-]/g, "");

  if (/^09\d{9}$/.test(value)) {
    return "+98" + value.slice(1);
  }

  if (/^989\d{9}$/.test(value)) {
    return "+" + value;
  }

  if (/^\+989\d{9}$/.test(value)) {
    return value;
  }

  return null;
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({
      success: false,
      message: "متد درخواست مجاز نیست."
    });
  }

  let createdUid = null;

  try {
    const {
      firstName,
      userId,
      gender,
      age,
      phone,
      password
    } = req.body || {};

    const normalizedPhone = normalizePhone(phone);
    const normalizedUserId = String(userId || "")
      .trim()
      .toLowerCase();

    const parsedAge = Number(age);

    if (
      typeof firstName !== "string" ||
      !firstName.trim() ||
      firstName.trim().length > 60 ||

      !/^[a-zA-Z0-9_]{3,20}$/.test(normalizedUserId) ||

      !["male", "female"].includes(gender) ||

      !normalizedPhone ||

      !Number.isInteger(parsedAge) ||
      parsedAge < 1 ||
      parsedAge > 120 ||

      typeof password !== "string" ||
      password.length < 8 ||
      password.length > 128
    ) {
      return res.status(400).json({
        success: false,
        message: "اطلاعات واردشده معتبر نیست."
      });
    }

    const credentialRef = adminDb
      .collection("phoneCredentials")
      .doc(normalizedPhone);

    const userIdRef = adminDb
      .collection("userIds")
      .doc(normalizedUserId);

    const existingPhone = await credentialRef.get();

    if (existingPhone.exists) {
      return res.status(409).json({
        success: false,
        message: "این شماره قبلاً ثبت شده است."
      });
    }

    const user = await adminAuth.createUser({
      displayName: firstName.trim()
    });

    createdUid = user.uid;

    const passwordHash = await bcrypt.hash(password, 12);

    await adminDb.runTransaction(async (transaction) => {
      const credential = await transaction.get(credentialRef);
      const existingUserId = await transaction.get(userIdRef);

      if (credential.exists) {
        throw new Error("PHONE_ALREADY_REGISTERED");
      }

      if (existingUserId.exists) {
        throw new Error("USER_ID_ALREADY_EXISTS");
      }

      transaction.set(credentialRef, {
        uid: user.uid,
        passwordHash,
        phone: normalizedPhone,
        createdAt: FieldValue.serverTimestamp()
      });

      transaction.set(userIdRef, {
        uid: user.uid,
        createdAt: FieldValue.serverTimestamp()
      });

      transaction.set(
        adminDb.collection("users").doc(user.uid),
        {
          firstName: firstName.trim(),
          userId: normalizedUserId,
          gender,
          age: parsedAge,
          createdAt: FieldValue.serverTimestamp()
        }
      );
    });

    const customToken = await adminAuth.createCustomToken(user.uid);

    return res.status(201).json({
      success: true,
      message: "ثبت‌نام با موفقیت انجام شد.",
      token: customToken
    });

  } catch (error) {
    if (createdUid) {
      try {
        await adminAuth.deleteUser(createdUid);
      } catch (cleanupError) {
        console.error("User cleanup failed.");
      }
    }

    if (error.message === "PHONE_ALREADY_REGISTERED") {
      return res.status(409).json({
        success: false,
        message: "این شماره قبلاً ثبت شده است."
      });
    }

    if (error.message === "USER_ID_ALREADY_EXISTS") {
      return res.status(409).json({
        success: false,
        message: "این شناسه قبلاً انتخاب شده است."
      });
    }

    console.error("Registration error:", error.message);

    return res.status(500).json({
      success: false,
      message: "ثبت‌نام انجام نشد. دوباره تلاش کنید."
    });
  }
}
