// lib/fileStorage.js
// Penyimpanan file NEXORA menggunakan Vercel Blob (cloud object storage).
// Perlu addon "Vercel Blob" di project Vercel Anda (env BLOB_READ_WRITE_TOKEN
// otomatis terisi begitu addon dihubungkan — lihat README.md).

const { put, del } = require("@vercel/blob");

// Upload buffer file ke Vercel Blob.
// pathname contoh: "uploads/proj-001/dokumen.pdf" atau "merged/proj-001-merged.zip"
async function saveFile(pathname, buffer, contentType) {
  const blob = await put(pathname, buffer, {
    access: "public",
    contentType,
    addRandomSuffix: true, // hindari bentrok nama file yang sama
  });
  return { url: blob.url, pathname: blob.pathname };
}

// Ambil isi file dari URL Blob (dipakai saat proses merge, untuk baca ulang file yang sudah diupload).
async function fetchFileBuffer(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Gagal mengambil file dari storage: ${res.status}`);
  const arrayBuffer = await res.arrayBuffer();
  return Buffer.from(arrayBuffer);
}

// Hapus file dari Blob (opsional, dipakai kalau ingin bersih-bersih).
async function deleteFile(url) {
  try {
    await del(url);
  } catch (err) {
    console.error("Gagal menghapus file dari Blob:", err.message);
  }
}

module.exports = { saveFile, fetchFileBuffer, deleteFile };
