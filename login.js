
const form = document.getElementById("loginForm");
const message = document.getElementById("message");
const loginBtn = document.getElementById("loginBtn");

form.addEventListener("submit", async (event) => {
  event.preventDefault();

  message.textContent = "";
  message.className = "";

  const formData = new FormData(form);
  const data = Object.fromEntries(formData.entries());

  data.phone = data.phone.replace(/\s/g, "");

  if (!/^09\d{9}$/.test(data.phone)) {
    message.textContent = "شماره تماس معتبر نیست.";
    message.className = "error";
    return;
  }

  loginBtn.disabled = true;
  loginBtn.textContent = "در حال ورود...";

  try {
    const response = await fetch("/api/login", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(data)
    });

    const result = await response.json();

    if (!response.ok || !result.success || !result.token) {
      throw new Error(result.message || "ورود انجام نشد.");
    }

    localStorage.setItem("userToken", result.token);
    localStorage.setItem("userInfo", JSON.stringify(result.user));

    message.textContent = "ورود موفق بود. در حال انتقال...";
    message.className = "success";

    setTimeout(() => {
      window.location.href = "users.html";
    }, 1000);

  } catch (error) {
    message.textContent = error.message || "ارتباط با سرور برقرار نشد.";
    message.className = "error";

  } finally {
    loginBtn.disabled = false;
    loginBtn.textContent = "ورود به حساب";
  }
});
