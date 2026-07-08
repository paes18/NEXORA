// lib/auth.js
// Helper JWT untuk autentikasi stateless.
// Dipakai sebagai pengganti express-session, karena serverless function
// tidak punya memory yang persisten antar request.

const jwt = require("jsonwebtoken");
const config = require("../config");

const TOKEN_MAX_AGE_MS = 8 * 60 * 60 * 1000; // 8 jam

function signUserToken(user) {
  return jwt.sign(
    { email: user.email, name: user.name },
    config.SESSION_SECRET,
    { expiresIn: "8h" }
  );
}

function verifyUserToken(token) {
  try {
    return jwt.verify(token, config.SESSION_SECRET);
  } catch (err) {
    return null;
  }
}

module.exports = { signUserToken, verifyUserToken, TOKEN_MAX_AGE_MS };
