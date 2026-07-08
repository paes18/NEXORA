// middleware/requireAuth.js
// Melindungi halaman/route yang hanya boleh diakses setelah login.
// Menggunakan JWT di cookie (bukan session server) supaya cocok dijalankan
// di serverless function Vercel.

const { verifyUserToken } = require("../lib/auth");
const { TOKEN_COOKIE_NAME } = require("../config");

function requireAuth(req, res, next) {
  const token = req.cookies[TOKEN_COOKIE_NAME];
  const user = token ? verifyUserToken(token) : null;

  if (user) {
    req.user = user;
    return next();
  }

  if (req.path.startsWith("/api/")) {
    return res.status(401).json({ ok: false, message: "Unauthorized. Silakan login." });
  }

  return res.redirect("/login.html");
}

module.exports = requireAuth;
