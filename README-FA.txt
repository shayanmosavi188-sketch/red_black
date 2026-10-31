پروژه فرم ثبت‌نام قرمز و مشکی
================================

ساختار فایل‌ها:
- index.html       صفحه فرم
- style.css        ظاهر صفحه
- script.js        ارسال اطلاعات فرم به سرور
- api/register.js  API سمت سرور برای ذخیره در Supabase
- package.json     وابستگی‌های پروژه

نکته مهم امنیتی:
کلید SUPABASE_SERVICE_ROLE_KEY را هرگز داخل فایل‌های HTML/JS یا GitHub قرار نده.
این کلید فقط باید در تنظیمات Environment Variables پروژه Vercel وارد شود.

متغیرهای لازم در Vercel:
1) SUPABASE_URL = آدرس پروژه Supabase
2) SUPABASE_SERVICE_ROLE_KEY = کلید service_role پروژه

جدول Supabase:
اگر جدول registrations را قبلاً ساخته‌ای، دوباره لازم نیست آن را بسازی.
ساختار مورد انتظار:
- first_name (text)
- last_name (text)
- age (smallint یا integer)
- phone (text)
- id (primary key)
- created_at (timestamp)

برای اجرای پروژه:
1) کل پوشه را در GitHub بارگذاری کن.
2) در Vercel، مخزن GitHub را Import کن.
3) در Project Settings > Environment Variables دو متغیر بالا را اضافه کن.
4) پروژه را Deploy کن.

این پروژه برای ثبت اطلاعات آزمایشی طراحی شده است. پیش از استفاده واقعی، سیاست حریم خصوصی،
محدودسازی درخواست‌ها، جلوگیری از ارسال هرزنامه و محافظت بیشتر از اطلاعات را اضافه کن.
