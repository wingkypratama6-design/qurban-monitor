# 🕌 Monitoring Operasional Qurban

Aplikasi web mobile-friendly untuk memonitor operasional qurban (pendaftaran hewan, penyembelihan, dan distribusi daging) dengan database **Supabase**.

## ✨ Fitur

- **Dashboard** — Ringkasan total hewan, status, dan progress operasional
- **Manajemen Hewan** — Tambah & lacak status hewan (sapi, kambing, domba, unta)
- **Data Donatur** — Catat penyumbang qurban
- **Penyembelihan** — Catat proses penyembelihan per hewan
- **Distribusi Daging** — Catat pembagian kepada penerima
- **Responsive** — Bisa dibuka lancar di HP & desktop
- **Autentikasi** — Login via Supabase Auth

## 🛠️ Cara Setup

### 1. Buat Project Supabase

1. Buka [https://supabase.com](https://supabase.com) → buat project baru
2. Masuk ke **SQL Editor**
3. Copy seluruh isi file `sql/schema.sql` lalu **Run**

### 2. Aktifkan Authentication

1. Di Supabase → **Authentication** → **Providers** → pastikan **Email** aktif
2. Buat user manual:
   - Authentication → Users → **Add user**
   - Isi email & password (contoh: `admin@qurban.com` / `password123`)

### 3. Ambil API Key

1. Supabase → **Project Settings** → **API**
2. Copy:
   - **Project URL**
   - **anon public** key

### 4. Konfigurasi Aplikasi

Buka file `js/app.js`, ganti baris berikut:

```js
const SUPABASE_URL = 'https://YOUR_PROJECT_ID.supabase.co';
const SUPABASE_ANON_KEY = 'YOUR_ANON_KEY_HERE';
```

### 5. Jalankan Aplikasi

**Cara termudah (langsung buka di browser/HP):**

- Upload folder `qurban-monitor` ke hosting (Netlify, Vercel, GitHub Pages, atau hosting biasa)
- Atau buka `index.html` langsung di browser (beberapa fitur butuh server lokal karena CORS)

**Dengan Live Server (disarankan untuk development):**

```bash
# Jika punya Node.js
npx serve .
# atau
python -m http.server 3000
```

Lalu buka di browser / HP (pastikan HP dan komputer satu jaringan WiFi jika pakai IP lokal).

## 📱 Akses dari HP

Setelah di-hosting (Netlify/Vercel sangat mudah & gratis):

1. Upload folder ini ke Netlify Drop atau Vercel
2. Dapatkan URL publik
3. Buka URL tersebut dari HP — tampilan otomatis menyesuaikan layar HP

Atau scan QR code dari URL tersebut.

## 📊 Struktur Database

| Tabel            | Fungsi                              |
|------------------|-------------------------------------|
| `profiles`       | Data user/petugas                   |
| `donors`         | Data donatur/penyumbang             |
| `animals`        | Data hewan qurban + status          |
| `slaughter_logs` | Catatan proses penyembelihan        |
| `distributions`  | Catatan distribusi daging           |

## 🔄 Alur Status Hewan

```
terdaftar → siap_sembelih → sedang_disembelih → selesai_sembelih → didistribusi
```

## 🔐 Keamanan

- Row Level Security (RLS) sudah diaktifkan
- Hanya user yang login (authenticated) yang bisa akses data
- Untuk production, sesuaikan policy RLS berdasarkan role (`admin` / `petugas`)

## 📁 Struktur File

```
qurban-monitor/
├── index.html          # Halaman utama (responsive)
├── js/
│   └── app.js          # Logic aplikasi + Supabase
├── sql/
│   └── schema.sql      # Schema database
└── README.md
```

---

Dibuat untuk memudahkan panitia qurban memantau operasional secara real-time dari HP maupun komputer.