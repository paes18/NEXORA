// config.js
// Konfigurasi utama aplikasi NEXORA (versi Vercel).
// Nilai di-set lewat Environment Variables di dashboard Vercel
// (untuk lokal, lewat file .env — lihat .env.example).

if (process.env.NODE_ENV !== "production") {
  require("dotenv").config();
}

const isProduction = process.env.VERCEL_ENV === "production" || process.env.NODE_ENV === "production";

module.exports = {
  // Kunci akses privat (Private Link Access)
  PRIVATE_ACCESS_KEY: process.env.NEXORA_ACCESS_KEY || "NEXORA-TEAM-2026",

  // Secret untuk sign JWT token login. WAJIB diganti & dirahasiakan di production.
  SESSION_SECRET: process.env.NEXORA_SESSION_SECRET || "nexora-super-secret-key-ubah-ini",

  GATE_COOKIE_NAME: "nexora_gate",
  TOKEN_COOKIE_NAME: "nexora_token",

  IS_PRODUCTION: isProduction,

  // Maksimal ukuran per file upload (bytes). Default 10MB
  // (Vercel serverless function punya limit body request ~4.5MB per default plan,
  // untuk file lebih besar pertimbangkan upload langsung ke client-side Blob).
  MAX_FILE_SIZE: Number(process.env.NEXORA_MAX_FILE_SIZE || 4 * 1024 * 1024),

  MAX_FILES_PER_UPLOAD: Number(process.env.NEXORA_MAX_FILES || 10),

  PORT: process.env.PORT || 3000,
};
