
const { createClient } = require("@supabase/supabase-js");

module.exports = async (req, res) => {
  if (req.method !== "POST") {
    return res.status(405).json({
      success: false,
      message: "متد درخواست مجاز نیست"
    });
  }

  const { firstName, lastName, age, phone } = req.body || {};

  if (
    typeof firstName !== "string" ||
    typeof lastName !== "string" ||
    typeof phone !== "string" ||
    !firstName.trim() ||
    !lastName.trim() ||
    firstName.trim().length > 60 ||
    lastName.trim().length > 60
  ) {
    return res.status(400).json({
      success: false,
      message: "لطفاً نام و نام خانوادگی معتبر وارد کنید"
    });
  }

  const parsedAge = Number(age);

  if (!Number.isInteger(parsedAge) || parsedAge < 1 || parsedAge > 120) {
    return res.status(400).json({
      success: false,
      message: "سن معتبر نیست"
    });
  }

  const cleanPhone = phone.replace(/[\s()-]/g, "");

  if (!/^09\d{9}$/.test(cleanPhone)) {
    return res.status(400).json({
      success: false,
      message: "شماره تماس باید با 09 شروع شود و 11 رقم باشد"
    });
  }

  const supabaseUrl = process.env.SUPABASE_URL;
  const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !supabaseKey) {
    console.error("Supabase environment variables are missing");

    return res.status(500).json({
      success: false,
      message: "تنظیمات پایگاه داده کامل نیست"
    });
  }

  try {
    const supabase = createClient(supabaseUrl, supabaseKey);

    const { error } = await supabase
      .from("registrations")
      .insert({
        first_name: firstName.trim(),
        last_name: lastName.trim(),
        age: parsedAge,
        phone: cleanPhone
      });

    if (error) {
      console.error("Supabase error:", error.message);

      return res.status(500).json({
        success: false,
        message: "ذخیره اطلاعات در پایگاه داده انجام نشد"
      });
    }

    return res.status(201).json({
      success: true,
      message: "ثبت‌نام با موفقیت انجام شد"
    });

  } catch (error) {
    console.error("Registration error:", error.message);

    return res.status(500).json({
      success: false,
      message: "خطای سرور در ثبت اطلاعات"
    });
  }
};
