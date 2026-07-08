// data/users.js
// Database pengguna HARDCODED. Hanya 6 akun ini yang bisa login.
//
// Password TIDAK disimpan plain text lagi — semua di-hash dengan bcrypt.
// Hash di bawah ini adalah hasil hash dari password "12345678".
// Untuk mengganti password salah satu akun, jalankan:
//   node scripts/hash-password.js "password-baru-anda"
// lalu tempel hash yang dihasilkan ke field `passwordHash` akun terkait.

const bcrypt = require("bcryptjs");

const USERS = [
  { email: "faiz@gmail.com", passwordHash: "$2b$10$lJxuNysqW/gs1Qfj1gcKietEOuL4.uP7hYWgokM83WhlSjhUss8bm", name: "Faiz" },
  { email: "rizaldi@gmail.com", passwordHash: "$2b$10$lJxuNysqW/gs1Qfj1gcKietEOuL4.uP7hYWgokM83WhlSjhUss8bm", name: "Rizaldi" },
  { email: "hilmy@gmail.com", passwordHash: "$2b$10$lJxuNysqW/gs1Qfj1gcKietEOuL4.uP7hYWgokM83WhlSjhUss8bm", name: "Hilmy" },
  { email: "yuda@gmail.com", passwordHash: "$2b$10$lJxuNysqW/gs1Qfj1gcKietEOuL4.uP7hYWgokM83WhlSjhUss8bm", name: "Yuda" },
  { email: "gibran@gmail.com", passwordHash: "$2b$10$lJxuNysqW/gs1Qfj1gcKietEOuL4.uP7hYWgokM83WhlSjhUss8bm", name: "Gibran" },
  { email: "rasya@gmail.com", passwordHash: "$2b$10$lJxuNysqW/gs1Qfj1gcKietEOuL4.uP7hYWgokM83WhlSjhUss8bm", name: "Rasya" },
];

function findUser(email, password) {
  const normalizedEmail = String(email || "").trim().toLowerCase();
  const user = USERS.find((u) => u.email === normalizedEmail);
  if (!user) return null;

  const valid = bcrypt.compareSync(String(password || ""), user.passwordHash);
  return valid ? user : null;
}

module.exports = { USERS, findUser };
