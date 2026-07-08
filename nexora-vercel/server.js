// server.js
// NEXORA - Internal Team Project Management Platform
// Versi Vercel: stateless (JWT auth), data di Vercel KV, file di Vercel Blob.

const express = require("express");
const cookieParser = require("cookie-parser");
const multer = require("multer");
const JSZip = require("jszip");
const PDFDocument = require("pdfkit");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const path = require("path");

const config = require("./config");
const { findUser } = require("./data/users");
const store = require("./data/store");
const fileStorage = require("./lib/fileStorage");
const { signUserToken } = require("./lib/auth");
const accessGate = require("./middleware/accessGate");
const requireAuth = require("./middleware/requireAuth");

const app = express();

app.set("trust proxy", 1);

// ---------- Setup dasar & keamanan ----------
app.use(helmet({ contentSecurityPolicy: false }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: { ok: false, message: "Terlalu banyak percobaan login. Coba lagi beberapa menit lagi." },
  standardHeaders: true,
  legacyHeaders: false,
});

// Upload disimpan di memory (buffer), lalu dikirim ke Vercel Blob — TIDAK ditulis ke disk lokal,
// karena filesystem serverless function bersifat sementara (read-only kecuali /tmp).
const ALLOWED_EXTENSIONS = [
  ".pdf", ".doc", ".docx", ".xls", ".xlsx", ".ppt", ".pptx",
  ".txt", ".csv", ".zip", ".rar",
  ".png", ".jpg", ".jpeg", ".gif", ".svg",
  ".json", ".md",
];

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: config.MAX_FILE_SIZE,
    files: config.MAX_FILES_PER_UPLOAD,
  },
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (!ALLOWED_EXTENSIONS.includes(ext)) {
      return cb(new Error(`Tipe file "${ext}" tidak diizinkan.`));
    }
    cb(null, true);
  },
});

// ---------- 1. Private Link Access Gate ----------
app.use(accessGate);

// ---------- Static files (setelah lolos gate) ----------
app.use(express.static(path.join(__dirname, "public")));

// ---------- Root ----------
app.get("/", (req, res) => {
  res.redirect("/login.html");
});

// ---------- 2. AUTH (JWT, stateless) ----------
app.post("/api/login", loginLimiter, (req, res) => {
  const { email, password } = req.body;
  const user = findUser(email, password);

  if (!user) {
    return res.status(401).json({ ok: false, message: "Email atau password salah." });
  }

  const token = signUserToken(user);
  res.cookie(config.TOKEN_COOKIE_NAME, token, {
    httpOnly: true,
    maxAge: 8 * 60 * 60 * 1000,
    secure: config.IS_PRODUCTION,
    sameSite: "lax",
  });

  res.json({ ok: true, user: { email: user.email, name: user.name } });
});

app.post("/api/logout", (req, res) => {
  res.clearCookie(config.TOKEN_COOKIE_NAME);
  res.json({ ok: true });
});

app.get("/api/me", requireAuth, (req, res) => {
  res.json({ ok: true, user: req.user });
});

app.get("/dashboard.html", (req, res, next) => {
  const { verifyUserToken } = require("./lib/auth");
  const token = req.cookies[config.TOKEN_COOKIE_NAME];
  const user = token ? verifyUserToken(token) : null;
  if (!user) return res.redirect("/login.html");
  next();
});

// ---------- 3. DATA DASHBOARD ----------
app.get("/api/projects", requireAuth, async (req, res) => {
  try {
    const projects = await store.getProjects();
    res.json({ ok: true, projects });
  } catch (err) {
    console.error(err);
    res.status(500).json({ ok: false, message: "Gagal mengambil data project." });
  }
});

app.get("/api/activities", requireAuth, async (req, res) => {
  try {
    const activities = await store.getActivities();
    res.json({ ok: true, activities });
  } catch (err) {
    console.error(err);
    res.status(500).json({ ok: false, message: "Gagal mengambil data aktivitas." });
  }
});

// ---------- Upload file ke Vercel Blob ----------
app.post("/api/projects/:id/upload", requireAuth, (req, res) => {
  const uploadHandler = upload.array("files", config.MAX_FILES_PER_UPLOAD);

  uploadHandler(req, res, async (err) => {
    if (err) {
      return res.status(400).json({ ok: false, message: err.message || "Upload gagal." });
    }

    try {
      const project = await store.getProjectById(req.params.id);
      if (!project) return res.status(404).json({ ok: false, message: "Project tidak ditemukan." });

      const uploadedFiles = [];
      for (const file of req.files || []) {
        const pathname = `uploads/${project.id}/${file.originalname}`;
        const blob = await fileStorage.saveFile(pathname, file.buffer, file.mimetype);
        uploadedFiles.push({ name: file.originalname, url: blob.url, size: file.size });
      }

      const updatedFiles = [...(project.files || []), ...uploadedFiles];
      await store.updateProject(project.id, { files: updatedFiles });

      await store.addActivity({
        user: req.user.name,
        action: "mengunggah file ke",
        target: project.name,
        time: "Baru saja",
      });

      res.json({ ok: true, uploaded: uploadedFiles.map((f) => f.name) });
    } catch (uploadErr) {
      console.error(uploadErr);
      res.status(500).json({ ok: false, message: "Gagal menyimpan file ke storage." });
    }
  });
});

// ---------- 4. MERGE PROJECT (gabungkan semua file jadi 1 ZIP di Blob) ----------
app.post("/api/projects/:id/merge", requireAuth, async (req, res) => {
  try {
    const project = await store.getProjectById(req.params.id);
    if (!project) return res.status(404).json({ ok: false, message: "Project tidak ditemukan." });

    const zip = new JSZip();

    for (const file of project.files || []) {
      const buffer = await fileStorage.fetchFileBuffer(file.url);
      zip.file(file.name, buffer);
    }

    const summary =
      `NEXORA - Ringkasan Project\n\n` +
      `Nama: ${project.name}\n` +
      `Deskripsi: ${project.description}\n` +
      `Pemilik: ${project.owner}\n` +
      `Status: Completed (Merged)\n` +
      `Tanggal merge: ${new Date().toISOString().slice(0, 10)}\n`;
    zip.file("ringkasan-project.txt", summary);

    const zipBuffer = await zip.generateAsync({ type: "nodebuffer" });
    const zipBlob = await fileStorage.saveFile(`merged/${project.id}-merged.zip`, zipBuffer, "application/zip");

    await store.updateProject(project.id, {
      merged: true,
      status: "Completed",
      progress: 100,
      lastUpdated: new Date().toISOString().slice(0, 10),
      mergedZipUrl: zipBlob.url,
    });

    await store.addActivity({
      user: req.user.name,
      action: "menggabungkan (merge) seluruh file pada",
      target: project.name,
      time: "Baru saja",
    });

    res.json({ ok: true, message: "Project berhasil digabungkan." });
  } catch (err) {
    console.error(err);
    res.status(500).json({ ok: false, message: "Gagal menggabungkan project.", error: err.message });
  }
});

// ---------- 5. DOWNLOAD PROJECT (ZIP hasil merge, dari Blob) ----------
app.get("/api/projects/:id/download", requireAuth, async (req, res) => {
  try {
    const project = await store.getProjectById(req.params.id);
    if (!project) return res.status(404).json({ ok: false, message: "Project tidak ditemukan." });

    if (!project.mergedZipUrl) {
      return res.status(404).json({ ok: false, message: "Belum ada hasil merge untuk project ini. Klik 'Merge' dulu." });
    }

    // Redirect ke URL Blob langsung (browser akan mendownload file dari sana).
    res.redirect(project.mergedZipUrl);
  } catch (err) {
    console.error(err);
    res.status(500).json({ ok: false, message: "Gagal mengambil file." });
  }
});

// ---------- 6. DOWNLOAD REPORT (PDF, digenerate langsung tanpa simpan file) ----------
app.get("/api/projects/:id/report", requireAuth, async (req, res) => {
  try {
    const project = await store.getProjectById(req.params.id);
    if (!project) return res.status(404).json({ ok: false, message: "Project tidak ditemukan." });

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="${project.name.replace(/\s+/g, "-")}-report.pdf"`
    );

    const doc = new PDFDocument({ margin: 50 });
    doc.pipe(res);

    doc.fillColor("#0B1F3A").fontSize(22).text("NEXORA", { align: "left" });
    doc.fontSize(12).fillColor("#555555").text("Team Project Report", { align: "left" }).moveDown(1);

    doc.strokeColor("#0B1F3A").lineWidth(2).moveTo(50, doc.y).lineTo(545, doc.y).stroke().moveDown(1);

    doc.fillColor("#111111").fontSize(16).text(project.name);
    doc.moveDown(0.5);
    doc.fontSize(11).fillColor("#333333");
    doc.text(`Deskripsi     : ${project.description}`);
    doc.text(`Pemilik       : ${project.owner}`);
    doc.text(`Status        : ${project.status}`);
    doc.text(`Progress      : ${project.progress}%`);
    doc.text(`Sudah digabung (merged) : ${project.merged ? "Ya" : "Belum"}`);
    doc.text(`Terakhir diperbarui : ${project.lastUpdated}`);
    doc.text(`Jumlah file terupload : ${(project.files || []).length}`);
    doc.moveDown(1);

    doc
      .fontSize(9)
      .fillColor("#888888")
      .text(`Laporan dibuat otomatis oleh sistem NEXORA pada ${new Date().toLocaleString("id-ID")}`);

    doc.end();
  } catch (err) {
    console.error(err);
    res.status(500).json({ ok: false, message: "Gagal membuat laporan." });
  }
});

// ---------- Fallback 404 ----------
app.use((req, res) => {
  res.status(404).send("404 - Halaman tidak ditemukan.");
});

// ---------- Global error handler ----------
app.use((err, req, res, next) => {
  console.error("Unhandled error:", err);
  res.status(500).json({ ok: false, message: "Terjadi kesalahan pada server." });
});

// Saat dijalankan lokal (bukan di Vercel), jalankan server seperti biasa.
if (!process.env.VERCEL) {
  app.listen(config.PORT, () => {
    console.log(`NEXORA berjalan di http://localhost:${config.PORT}`);
    console.log(`Private link akses: http://localhost:${config.PORT}/?key=${config.PRIVATE_ACCESS_KEY}`);
  });
}

// Vercel butuh module export dari app-nya (dijalankan sebagai serverless function).
module.exports = app;
