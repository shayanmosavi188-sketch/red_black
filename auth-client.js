// ==============================
// جایگزین فایربیس سمت مرورگر
// فقط با دامنه‌ی خودمون (/api/...) حرف می‌زنه
// ==============================

const RETURN_KEY = "redBlackRegistrationReturn";

// کاربر وارد‌شده یا null (اگه وارد نشده)
// اگه اینترنت یا سرور مشکل داشته باشه، خطا پرتاب می‌کنه
// تا اشتباهاً کاربر رو به صفحه‌ی ورود نفرستیم
export async function getCurrentUser() {
  const response = await fetch("/api/me", {
    cache: "no-store",
    credentials: "same-origin"
  });

  if (response.status === 401) return null;

  let result = null;

  try {
    result = await response.json();
  } catch (error) {
    // جواب JSON نبود
  }

  if (!response.ok || !result?.success) {
    throw new Error(result?.message || "دریافت اطلاعات کاربر ناموفق بود.");
  }

  return result.user;
}

export async function logout() {
  await fetch("/api/me", {
    method: "DELETE",
    credentials: "same-origin"
  });
}

// صفحه‌ی فعلی یادآوری می‌شه تا بعد از ورود دوباره بهش برگرده
function rememberCurrentPage() {
  try {
    const page = window.location.pathname.split("/").pop();

    if (page) {
      sessionStorage.setItem(RETURN_KEY, page);
    }
  } catch (error) {
    console.warn(error);
  }
}

// مثل fetch، ولی اگه نشست تموم شده باشه (۴۰۱) کاربر رو به صفحه‌ی ورود می‌بره
// و بعد از ورود به همین صفحه برمی‌گردونه
export async function apiFetch(url, options = {}) {
  const response = await fetch(url, {
    credentials: "same-origin",
    cache: "no-store",
    ...options
  });

  if (response.status === 401) {
    rememberCurrentPage();

    setTimeout(() => {
      window.location.href = "./login.html";
    }, 1500);

    throw new Error("نشستت تموم شده. دوباره وارد شو.");
  }

  return response;
}
