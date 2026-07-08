# NEXORA — Versi Vercel (Serverless)

Versi ini sudah diadaptasi supaya jalan di **Vercel** (serverless functions).
Tiga komponen yang tadinya "stateful" sudah diganti:

| Komponen | Teknologi |
|---|---|
| Data project & aktivitas tim | **Upstash Redis** (integrasi "Redis" di Vercel Marketplace) |
| File upload & hasil merge ZIP | **Vercel Blob** |
| Login session | **JWT di cookie** (stateless, tidak butuh memory server) |

> Catatan: awalnya draft ini pakai "Vercel KV", tapi produk itu **sudah
> dihentikan** oleh Vercel dan diganti integrasi Redis (Upstash). Kode di
> project ini sudah pakai `@upstash/redis`, bukan `@vercel/kv` yang deprecated.

---

## 1. Struktur Folder

```
nexora-vercel/
├── server.js               # Express app, di-export sebagai serverless function
├── vercel.json              # Konfigurasi build & routing Vercel
├── config.js
├── package.json
├── .env.example
│
├── data/
│   ├── users.js             # 6 akun, password di-hash bcrypt
│   ├── store.js             # Baca/tulis data lewat Upstash Redis
│   └── seed-data.json       # Data awal (otomatis dimasukkan sekali ke Redis)
│
├── lib/
│   ├── auth.js               # Sign & verify JWT (pengganti session)
│   └── fileStorage.js        # Upload/ambil file lewat Vercel Blob
│
├── middleware/
│   ├── accessGate.js         # Private Link Access (cookie, stateless)
│   └── requireAuth.js        # Cek JWT di cookie
│
├── scripts/
│   └── hash-password.js
│
└── public/
    ├── login.html / dashboard.html / access-denied.html
    ├── css/style.css
    └── js/login.js, dashboard.js
```

---

## 2. Langkah Deploy ke Vercel

### A. Push ke GitHub

```bash
cd nexora-vercel
git init
git add .
git commit -m "NEXORA - versi Vercel"
```
Buat repo baru di GitHub, lalu push ke sana.

### B. Import Project di Vercel

1. Buka **vercel.com** → **Add New → Project** → import repo GitHub tadi.
2. Framework Preset: pilih **Other** (karena ini Express biasa, bukan Next.js).
3. Klik **Deploy** dulu (nanti akan error/kosong karena database belum ada — itu wajar, lanjut ke langkah C).

### C. Tambahkan Redis (pengganti database)

1. Di dashboard project Vercel → tab **Storage** → **Create Database** (atau **Marketplace**) → pilih **Redis** (disediakan oleh Upstash).
2. Ikuti wizard-nya, hubungkan ke project ini.
3. Vercel otomatis menambahkan environment variable `KV_REST_API_URL` dan `KV_REST_API_TOKEN` ke project Anda (kode di `data/store.js` sudah otomatis membaca variabel ini).

### D. Tambahkan Blob (penyimpanan file)

1. Masih di tab **Storage** → **Create Database** → pilih **Blob**.
2. Hubungkan ke project ini. Vercel otomatis menambahkan `BLOB_READ_WRITE_TOKEN`.

### E. Set Environment Variables Tambahan

Di **Project Settings → Environment Variables**, tambahkan:

| Key | Value |
|---|---|
| `NEXORA_ACCESS_KEY` | kode akses privat pilihan Anda, mis. `NEXORA-TEAM-2026` |
| `NEXORA_SESSION_SECRET` | string acak & panjang (generate: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`) |
| `NODE_ENV` | `production` |

### F. Redeploy

Kembali ke tab **Deployments** → klik **Redeploy** pada deployment terakhir (supaya environment variable baru dipakai).

### G. Selesai

Vercel akan memberi URL publik, misalnya `https://nexora-xxxx.vercel.app`.
Bagikan link akses ke tim dengan format:

```
https://nexora-xxxx.vercel.app/?key=NEXORA-TEAM-2026
```

---

## 3. Development di Lokal (opsional, sebelum deploy)

Vercel CLI bisa menjalankan project ini secara lokal sambil tetap konek ke
Redis & Blob yang sungguhan (setelah langkah C & D di atas selesai):

```bash
npm install -g vercel
vercel link                 # hubungkan folder ini ke project Vercel Anda
vercel env pull .env        # otomatis download semua env var ke .env lokal
npm install
vercel dev                  # jalankan lokal, tetap pakai Redis & Blob asli
```

---

## 4. Akun Login

Password semua akun: **12345678** (tersimpan sebagai hash bcrypt, aman).

| Email | Password |
|---|---|
| faiz@gmail.com | 12345678 |
| rizaldi@gmail.com | 12345678 |
| hilmy@gmail.com | 12345678 |
| yuda@gmail.com | 12345678 |
| gibran@gmail.com | 12345678 |
| rasya@gmail.com | 12345678 |

Ganti password lewat:
```bash
node scripts/hash-password.js "password-baru"
```
lalu tempel hash-nya ke `data/users.js`.

---

## 5. Batasan Khusus di Vercel (Penting Dibaca)

- **Ukuran file upload dibatasi ~4MB per file.** Ini bukan batasan dari kode
  NEXORA, tapi batas bawaan Vercel: request body ke serverless function
  maksimal 4.5MB. Kalau tim perlu upload file lebih besar, solusinya adalah
  "client-side upload" langsung ke Vercel Blob dari browser (butuh
  pengembangan tambahan) — bisa saya bantu kalau dibutuhkan nanti.
- **Rate-limit login** (anti brute-force) saat ini pakai memory per-instance,
  jadi efektivitasnya berkurang di lingkungan serverless (tiap instance
  function punya hitungan sendiri-sendiri). Untuk perlindungan lebih kuat,
  bisa upgrade ke rate-limiter berbasis Redis (Upstash punya library
  `@upstash/ratelimit` khusus untuk ini).
- **Biaya**: Upstash Redis & Vercel Blob punya free tier yang cukup untuk tim
  kecil, tapi tetap cek dashboard billing masing-masing untuk detail limit
  terbaru.

---

## 6. Fitur Utama (Ringkasan)

- **Private Link Access** — hanya bisa dibuka lewat link berisi `?key=...`.
- **Login aman** — 6 akun hardcoded, password di-hash bcrypt, JWT di cookie.
- **Dashboard** — ringkasan project & aktivitas tim, data dari Redis (persisten, dibagi semua orang).
- **Upload file** — tersimpan di Vercel Blob, dibatasi tipe & ukuran file.
- **Merge project** — gabungkan semua file project jadi satu ZIP di Blob.
- **Download ZIP** hasil merge, dan **Download Report PDF** otomatis.
- **Serverless-ready** — jalan sepenuhnya di Vercel tanpa server yang perlu di-maintain 24/7.
