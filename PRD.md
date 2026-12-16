# Product Requirements Document (PRD)
## Layanan Pengecekan Plagiarisme (Turnitin) — BPPP USNI

- **Unit Kerja**: Biro Pusat Pengetahuan dan Perpustakaan (BPPP) Universitas Satya Negara Indonesia (USNI)
- **Dasar Regulasi**: SK Rektor USNI Nomor `044/SK/R-USNI/VIII/2026`
- **Arsitektur**: HTML + CSS + JavaScript murni (tanpa build step), terintegrasi Supabase (PostgreSQL + Storage) dengan mode fallback lokal (`localStorage`), siap deploy ke Vercel.

---

## 1. Tujuan Produk
Menyediakan portal layanan mandiri bagi mahasiswa USNI untuk mengajukan uji plagiarisme Turnitin serta dashboard operasional bagi staf pustakawan dan Kepala Biro BPPP untuk memverifikasi naskah, memantau SLA maksimal 1 hari kerja, mengirim hasil resmi via email, menerbitkan Surat Pernyataan Bebas Plagiarisme, dan menyusun laporan periodik.

## 2. Peran Pengguna (Roles)
1. **Mahasiswa**
   - Registrasi akun & login menggunakan NIM dan password.
   - Mengajukan pengecekan Proposal Skripsi/Tesis, Skripsi (S1), atau Tesis (S2).
   - Memantau status progres pribadi (3 tahap: *Terkirim → Sedang Diperiksa → Selesai*).
   - Mengajukan revisi ulang jika hasil *Belum Lulus*.
   - Mengisi survei kepuasan layanan wajib (1–5 bintang + komentar) sebelum mengunduh PDF hasil Turnitin & Surat Bebas Plagiarisme.
2. **Staf Pustakawan** (`admin` / `admin`)
   - Melihat 5 KPI utama (Total Naskah, Menunggu Proses, Capaian SLA, Rata-rata Durasi, Rata-rata Rating).
   - Mengelola 3 tab antrean terpisah (Proposal, Skripsi S1, Tesis S2) dengan pencarian dan filter pustakawan pemeriksa.
   - Mengunduh naskah Word (`.doc`/`.docx`) & bukti ACC pembimbing.
   - Menandai tiket *Sedang Diperiksa*, menginput nilai Similarity (%) & Indikasi AI (%), mengunggah PDF hasil Turnitin, serta mengirim email resmi via Gmail (`perpustakaan@usni.ac.id`).
   - Mengunduh Rekap Excel (`.xls`) per kategori dan Laporan Lengkap SLA Landscape (`.doc`).
3. **Kepala Biro BPPP** (`kabiro` / `kabiro`)
   - Memiliki seluruh akses dashboard staf pustakawan.
   - Memiliki hak eksklusif untuk memberikan atau membatalkan **Pengesahan ACC Kepala Biro BPPP** pada hasil pemeriksaan.

## 3. Aturan Bisnis & SLA
- **Format Naskah Utama**: Wajib Microsoft Word (`.doc` / `.docx`).
- **Ambang Kelulusan (SK Rektor No. 044/SK/R-USNI/VIII/2026)**:
  - **Proposal**: Otomatis **Lulus** berapapun persentasenya sebagai acuan penulisan.
  - **Skripsi (S1)**: Lulus jika `Similarity ≤ 30%` dan `Indikasi AI ≤ 30%`.
  - **Tesis (S2)**: Lulus jika `Similarity ≤ 20%` dan `Indikasi AI ≤ 20%`.
- **Target SLA**: Maksimal **1 Hari Kerja** (`≤ 1.440 menit` hari kerja Senin–Jumat; Sabtu & Minggu tidak dihitung).
- **Surat Pernyataan Bebas Plagiarisme (`.doc`)**: Hanya diterbitkan untuk **Skripsi (S1)** dan **Tesis (S2)** yang berstatus **Selesai & Lulus** (tidak diterbitkan untuk Proposal).

## 4. Arsitektur Data (Supabase)
- `public.staff_users`: Akun login staf pustakawan & kepala biro.
- `public.student_accounts`: Akun mahasiswa (NIM sebagai primary key).
- `public.plagiarism_submissions`: Data tiket, file, hasil Turnitin, SLA, ACC Kabiro, dan survei kepuasan.
- Bucket Storage `plagiarism-files`: Menyimpan berkas naskah Word, bukti ACC, dan PDF hasil Turnitin (maksimal 20 MB per file).
