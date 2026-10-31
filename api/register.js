const { createClient } = require("@supabase/supabase-js");

module.exports = async (req, res) => {
  if (req.method !== "POST") {
    return res.status(405).json({ message: "متد درخواست مجاز نیست" });
  }

  const { firstName, lastName, age, phone } = req.body || {};

  if (
    typeof firstName !== "string" ||
    typeof lastName !== "string" ||
    typeof phone !== "string" ||
    !firstName.trim() ||
    !lastName.trim() ||
    !phone.trim() ||
    firstName.trim().length > 60 ||
    lastName.trim().length > 60
  ) {
    return res.status(400).json({ message: "لطفاً اطلاعات معتبر وارد کنید" });
  }

  const parsedAge = Number(age);
  if (!Number.isInteger(parsedAge) || parsedAge < 1 || parsedAge > 120) {
    return res.status(400).json({ message: "سن معتبر نیست" });
  }

  const cleanPhone = phone.replace(/[\\s()-]/g, "");
  if (!/^\\+?\\d{7,15}$/.test(cleanPhone)) {
    return res.status(400).json({ message: "شماره تماس معتبر نیست" });
  }

  const supabaseUrl = process.env.SUPABASE_URL;
  const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !supabaseKey) {
    console.error("Supabase environment variables are missing");
    return res.status(500).json({ message: "تنظیمات پایگاه داده کامل نیست" });
  }

  try {
    const supabase = createClient(supabaseUrl, supabaseKey);

    const { error } = await supabase.from("registrations").insert({
      first_name: firstName.trim(),
      last_name: lastName.trim(),
      age: parsedAge,
      phone: cleanPhone
    });

    if (error) throw error;

    return res.status(201).json({
      success: true,
      message: "ثبت‌نام با موفقیت انجام شد"
    });
  } catch (error) {
    console.error("Registration insert failed:", error);
    return res.status(500).json({ message: "خطا در ذخیره اطلاعات؛ دوباره تلاش کنید" });
  }
};
