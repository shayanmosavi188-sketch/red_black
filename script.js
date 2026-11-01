
const form = document.getElementById("registrationForm");
const message = document.getElementById("message");
const submitBtn = document.getElementById("submitBtn");

form.addEventListener("submit", async (event) => {
  event.preventDefault();

  message.textContent = "";
  message.className = "";

  const formData = new FormData(form);
  const data = Object.fromEntries(formData.entries());

  data.firstName = data.firstName.trim();
  data.lastName = data.lastName.trim();
  data.phone = data.phone.replace(/\s/g, "");
  data.age = Number(data.age);

  if (!data.firstName || !data.lastName) {
    message.textContent = "نام و نام خانوادگی را وارد کنید.";
    message.className = "error";
    return;
  }

  if (!Number.isInteger(data.age) || data.age < 1 || data.age > 120) {
    message.textContent = "سن واردشده معتبر نیست.";
    message.className = "error";
    return;
  }

  if (!/^09\d{9}$/.test(data.phone)) {
    message.textContent = "شماره تماس باید ۱۱ رقم و با 09 شروع شود.";
    message.className = "error";
    return;
  }

  if (data.password.length < 8) {
    message.textContent = "رمز عبور باید حداقل ۸ کاراکتر باشد.";
    message.className = "error";
    return;
  }

  submitBtn.disabled = true;
  submitBtn.textContent = "در حال ثبت...";

  try {
    const response = await fetch("/api/register", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(data)
    });

    const result = await response.json();

    if (!response.ok || !result.success) {
      throw new Error(result.message || "ثبت‌نام انجام نشد.");
    }

    message.textContent = "ثبت‌نام با موفقیت انجام شد.";
    message.className = "success";

    form.reset();

    setTimeout(() => {
      window.location.href = "login.html";
    }, 1500);

  } catch (error) {
    message.textContent =
      error.message || "ارتباط با سرور برقرار نشد.";

    message.className = "error";

  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = "ثبت‌نام";
  }
});
