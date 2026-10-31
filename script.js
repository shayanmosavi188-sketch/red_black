const form = document.getElementById("registrationForm");
const message = document.getElementById("message");
const submitBtn = document.getElementById("submitBtn");

form.addEventListener("submit", async (event) => {
  event.preventDefault();

  message.textContent = "";
  message.className = "";
  submitBtn.disabled = true;
  submitBtn.textContent = "در حال ثبت...";

  const formData = new FormData(form);
  const data = Object.fromEntries(formData.entries());

  try {
    const response = await fetch("/api/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data)
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.message || "ثبت اطلاعات انجام نشد");
    }

    message.textContent = result.message || "ثبت‌نام موفق بود";
    message.className = "success";
    form.reset();
  } catch (error) {
    message.textContent = error.message || "ارتباط با سرور برقرار نشد";
    message.className = "error";
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = "ثبت‌نام";
  }
});
