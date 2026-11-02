
import { adminAuth, adminDb } from "../lib/firebaseAdmin.js";
import bcrypt from "bcryptjs";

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

  try {
    const { phone, password } = req.body || {};
    const normalizedPhone = normalizePhone(phone);

    if (
      !normalizedPhone ||
      typeof password !== "string" ||
      password.length < 1 ||
      password.length > 128
    ) {
      return res.status(400).json({
        success: false,
        message: "شماره موبایل یا رمز عبور نامعتبر است."
      });
    }

    const credentialRef = adminDb
      .collection("phoneCredentials")
      .doc(normalizedPhone);

    const credentialSnapshot = await credentialRef.get();

    if (!credentialSnapshot.exists) {
      return res.status(401).json({
        success: false,
        message: "شماره موبایل یا رمز عبور اشتباه است."
      });
    }

    const credential = credentialSnapshot.data();

    const passwordIsValid = await bcrypt.compare(
      password,
      credential.passwordHash
    );

    if (!passwordIsValid) {
      return res.status(401).json({
        success: false,
        message: "شماره موبایل یا رمز عبور اشتباه است."
      });
    }

    const customToken = await adminAuth.createCustomToken(
      credential.uid
    );

    return res.status(200).json({
      success: true,
      message: "ورود موفقیت‌آمیز بود.",
      token: customToken
    });

  } catch (error) {
    console.error("Login error:", error.message);

    return res.status(500).json({
      success: false,
      message: "ورود انجام نشد. دوباره تلاش کنید."
    });
  }
}

