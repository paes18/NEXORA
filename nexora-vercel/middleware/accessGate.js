// middleware/accessGate.js
// Memastikan website HANYA bisa diakses lewat link khusus (?key=...).
// Setelah key valid terverifikasi sekali, disimpan di cookie agar user
// tidak perlu menempelkan key di URL setiap saat selama sesi browser aktif.

const { PRIVATE_ACCESS_KEY, GATE_COOKIE_NAME } = require("../config");

function accessGate(req, res, next) {
  // Izinkan file statis (css/js) & halaman access-denied tanpa gate,
  // supaya halaman access-denied bisa menampilkan style dengan benar.
  if (
    req.path.startsWith("/css") ||
    req.path.startsWith("/js") ||
    req.path === "/access-denied.html"
  ) {
    return next();
  }

  const keyFromQuery = req.query.key;
  const hasValidCookie = req.cookies[GATE_COOKIE_NAME] === PRIVATE_ACCESS_KEY;

  if (keyFromQuery === PRIVATE_ACCESS_KEY) {
    // Set cookie gate, valid 12 jam
    res.cookie(GATE_COOKIE_NAME, PRIVATE_ACCESS_KEY, {
      httpOnly: true,
      maxAge: 12 * 60 * 60 * 1000,
      sameSite: "lax",
    });
    return next();
  }

  if (hasValidCookie) {
    return next();
  }

  // Tidak ada key valid & tidak ada cookie valid -> tolak akses
  return res.status(403).sendFile(
    require("path").join(__dirname, "../public/access-denied.html")
  );
}

module.exports = accessGate;
