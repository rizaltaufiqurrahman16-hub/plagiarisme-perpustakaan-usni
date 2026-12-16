# Layanan Pengecekan Plagiarisme (Turnitin) — BPPP USNI

Aplikasi web **HTML + CSS + JavaScript murni** (tanpa perlu `npm install` atau build step) untuk **Biro Pusat Pengetahuan dan Perpustakaan (BPPP) Universitas Satya Negara Indonesia (USNI)** sesuai **SK Rektor No. 044/SK/R-USNI/VIII/2026**.

Mendukung **Mode Lokal (offline/demo via `localStorage`)** secara langsung dengan membuka `index.html`, serta siap dihubungkan ke **Supabase** (PostgreSQL + Storage) dan di-deploy instan ke **Vercel**.

---

## Fitur Utama

1. **Portal Mahasiswa**:
   - Login / Daftar akun pribadi berbasis NIM.
   - Formulir pengajuan 3 langkah (Identitas, Kategori Karya & Akademik, Upload Word `.doc`/`.docx` & Bukti ACC).
   - Pelacakan progres 3 tahap (*Terkirim → Sedang Diperiksa → Selesai*) dan tombol **Kirim Ulang Revisi** jika belum lulus.
   - **Survei Kepuasan Wajib** (1–5 bintang) sebelum membuka unduhan **PDF Hasil Turnitin** & **Surat Pernyataan Bebas Plagiarisme (`.doc`)**.
2. **Dashboard Pustakawan & Kepala Biro BPPP**:
   - 5 Kartu KPI berwarna (Total Naskah, Menunggu Proses, Capaian SLA, Rata-rata Durasi, Rata-rata Rating) + Jam WIB live.
   - 3 Tab Antrean terpisah (**Proposal**, **Skripsi S1 ≤ 30%**, **Tesis S2 ≤ 20%**) lengkap dengan pencarian & filter pemeriksa.
   - Modal **Input Hasil Turnitin** dengan evaluasi kelulusan otomatis + upload PDF hasil Turnitin.
   - Modal **Kirim Email Resmi** terintegrasi draf Gmail (`perpustakaan@usni.ac.id`) + unduh lampiran PDF otomatis.
   - **Pengesahan ACC Kepala Biro BPPP** khusus akun `kabiro`.
   - **Tab Rekap & Unduh Laporan SLA**: Ekspor **Rekap Excel (`.xls`)** per kategori dan **Laporan Lengkap SLA Landscape (`.doc`)** dengan blok tanda tangan pejabat BPPP.

---

## Akun Demo Bawaan

- **Mahasiswa S1**: NIM `220200011` | Password `123`
- **Mahasiswa S2**: NIM `241100033` | Password `123`
- **Staf Pustakawan**: Username `admin` | Password `admin`
- **Kepala Biro BPPP (ACC)**: Username `kabiro` | Password `kabiro`

---

## Cara Menjalankan di Komputer (Tanpa Install Apapun)

Cukup klik dua kali file **`index.html`** — aplikasi langsung terbuka di browser dalam **Mode Lokal (Demo)**.

---

## Panduan Setup Online (Supabase + GitHub + Vercel)

### 1. Setup Database Supabase
1. Buka [Supabase Dashboard](https://supabase.com/dashboard) dan buat project baru.
2. Masuk ke **SQL Editor** → **New query** → salin seluruh isi file [`supabase/schema.sql`](supabase/schema.sql) → klik **Run**.
   *(Otomatis membuat tabel `staff_users`, `student_accounts`, `plagiarism_submissions`, RLS, bucket Storage `plagiarism-files`, dan data demo awal).*
3. Ambil kunci API di **Project Settings** → **API**:
   - **Project URL** (`https://xxxxx.supabase.co`)
   - **anon public key** (`eyJhbGci...`)

### 2. Hubungkan & Deploy ke Vercel
1. Push atau upload seluruh isi folder ini ke repository GitHub Anda.
2. Buka [Vercel Dashboard](https://vercel.com) → **Add New...** → **Project** → pilih repository GitHub Anda.
3. Pada **Framework Preset**, pilih **Other** (tidak perlu Build Command / Install Command).
4. Tambahkan **Environment Variables**:
   - `SUPABASE_URL` = *(Project URL Supabase Anda)*
   - `SUPABASE_ANON_KEY` = *(Anon Key Supabase Anda)*
   *(Alternatif tanpa Vercel ENV: isi langsung di `js/config.js`, atau klik tombol **Mode Lokal (Demo)** di pojok kanan atas aplikasi untuk memasukkan URL & Key Supabase secara langsung).*
5. Klik **Deploy** — aplikasi langsung live!

---

## Struktur File Proyek

```text
├── index.html                  # Halaman utama (Portal Mahasiswa, Dashboard Pustakawan/Kabiro & 3 Modal)
├── css/
│   └── style.css               # Styling institusional BPPP USNI (responsif desktop & mobile)
├── js/
│   ├── config.js               # Konstanta USNI, data demo, & resolusi konfigurasi Supabase
│   ├── utils.js                # Utilitas waktu, perhitungan SLA hari kerja, SK Rektor 044/2026 & draf email
│   ├── storage.js              # Layer data terpadu (Supabase PostgreSQL + Storage & fallback localStorage)
│   ├── export.js               # Generator Surat Bebas Plagiasi (.doc), Rekap Excel (.xls), & Laporan SLA (.doc)
│   └── app.js                  # Controller utama seluruh alur Mahasiswa, Pustakawan, & Kepala Biro
├── api/
│   └── config.js               # Endpoint Vercel untuk membaca ENV SUPABASE_URL & SUPABASE_ANON_KEY
├── supabase/
│   └── schema.sql              # Skema PostgreSQL, RLS, Storage bucket plagiarism-files & seed data
├── .env.example                # Contoh variabel environment Vercel
├── .gitignore                  # Pengaturan file yang diabaikan Git
├── PRD.md                      # Product Requirements Document
└── README.md                   # Panduan penggunaan, setup Supabase & deploy Vercel
```
