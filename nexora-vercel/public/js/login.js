// public/js/login.js

const form = document.getElementById("loginForm");
const errorMsg = document.getElementById("errorMsg");
const loginBtn = document.getElementById("loginBtn");

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  errorMsg.textContent = "";
  loginBtn.disabled = true;
  loginBtn.textContent = "Memproses...";

  const email = document.getElementById("email").value;
  const password = document.getElementById("password").value;

  try {
    const res = await fetch("/api/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    const data = await res.json();

    if (!data.ok) {
      errorMsg.textContent = data.message || "Login gagal.";
      loginBtn.disabled = false;
      loginBtn.textContent = "Masuk";
      return;
    }

    window.location.href = "/dashboard.html";
  } catch (err) {
    errorMsg.textContent = "Terjadi kesalahan koneksi. Coba lagi.";
    loginBtn.disabled = false;
    loginBtn.textContent = "Masuk";
  }
});
