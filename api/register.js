
const { createClient } = require("@supabase/supabase-js");

module.exports = async (req, res) => {
  if (req.method !== "POST") {
    return res.status(405).json({
      success: false,
      message: "متد درخواست مجاز نیست"
    });
  }

  try {
    const { firstName, lastName, age, phone } = req.body || {};

    if (
      typeof firstName !== "string" ||
      typeof lastName !== "string" ||
      typeof phone !== "string" ||
      !firstName.trim() ||
      !lastName.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "نام و نام خانوادگی معتبر نیست"
      });
    }

    const parsedAge = Number(age);

    if (
      !Number.isInteger(parsedAge) ||
      parsedAge < 1 ||
      parsedAge > 120
    ) {
      return res.status(400).json({
        success: false,
        message: "سن معتبر نیست"
      });
    }

    const cleanPhone = phone.replace(/[\s()-]/g, "");

    if (!/^09\d{9}$/.test(cleanPhone)) {
      return res.status(400).json({
        success: false,
        message: "شماره تماس معتبر نیست"
      });
    }

    const supabaseUrl = process.env.SUPABASE_URL;
    const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!supabaseUrl || !supabaseKey) {
      console.error("Supabase environment variables are missing");

      return res.status(500).json({
        success: false,
        message: "تنظیمات پایگاه داده ناقص است"
      });
    }

    const supabase = createClient(
      supabaseUrl,
      supabaseKey
    );

    const { data, error } = await supabase
      .from("registrations")
      .insert({
        first_name: firstName.trim(),
        last_name: lastName.trim(),
        age: parsedAge,
        phone: cleanPhone
      })
      .select();

    if (error) {
      console.error("Supabase error:", error);

      return res.status(500).json({
        success: false,
        message: "ذخیره اطلاعات در پایگاه داده انجام نشد",
        error: error.message,
        code: error.code
      });
    }

    return res.status(201).json({
      success: true,
      message: "ثبت‌نام با موفقیت انجام شد"
    });

  } catch (error) {
    console.error("Registration error:", error);

    return res.status(500).json({
      success: false,
      message: "خطای داخلی سرور"
    });
  }
};
