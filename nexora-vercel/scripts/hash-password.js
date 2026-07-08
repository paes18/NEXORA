// scripts/hash-password.js
// Cara pakai: node scripts/hash-password.js "password-baru-anda"
// Hasil hash-nya tempel ke field `passwordHash` di data/users.js

const bcrypt = require("bcryptjs");

const plainPassword = process.argv[2];

if (!plainPassword) {
  console.log("Cara pakai: node scripts/hash-password.js \"password-baru-anda\"");
  process.exit(1);
}

const hash = bcrypt.hashSync(plainPassword, 10);
console.log("\nHash bcrypt untuk password tersebut:\n");
console.log(hash);
console.log("\nTempel hash di atas ke field 'passwordHash' akun terkait di data/users.js\n");
