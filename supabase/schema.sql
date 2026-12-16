-- ============================================================================
-- LAYANAN PENGECEKAN PLAGIARISME (TURNITIN) — BPPP USNI
-- Regulasi: SK Rektor USNI Nomor 044/SK/R-USNI/VIII/2026
-- Skema Database Supabase PostgreSQL + RLS + Storage + Seed Data Awal
-- Aman dijalankan ulang (idempotent) di Supabase Dashboard -> SQL Editor
-- ============================================================================

create extension if not exists "pgcrypto";

-- ----------------------------------------------------------------------------
-- 1. FUNGSI HELPER UPDATED_AT
-- ----------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ----------------------------------------------------------------------------
-- 2. TABEL STAFF_USERS (Login Staf Pustakawan & Kepala Biro BPPP)
-- ----------------------------------------------------------------------------
create table if not exists public.staff_users (
  id uuid primary key default gen_random_uuid(),
  username text not null unique,
  password text not null,
  full_name text not null,
  role text not null check (role in ('pustakawan', 'kabiro')),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.normalize_staff_user()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.username := lower(btrim(new.username));
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists trg_staff_users_normalize on public.staff_users;
create trigger trg_staff_users_normalize
  before insert or update on public.staff_users
  for each row execute function public.normalize_staff_user();

insert into public.staff_users (username, password, full_name, role, is_active)
values
  ('admin', 'admin', 'Staf Pustakawan BPPP USNI', 'pustakawan', true),
  ('kabiro', 'kabiro', 'Febri Nurul Huda, S.IP, MM.', 'kabiro', true)
on conflict (username) do nothing;

-- ----------------------------------------------------------------------------
-- 3. TABEL STUDENT_ACCOUNTS (Akun Mahasiswa USNI)
-- ----------------------------------------------------------------------------
create table if not exists public.student_accounts (
  nim text primary key,
  nama text not null,
  email text not null,
  no_hp text not null default '',
  jenjang text not null default 'S1' check (jenjang in ('S1', 'S2')),
  kampus text not null default 'Kampus A',
  fakultas text not null default 'Fakultas Teknik',
  prodi text not null default 'Teknik Informatika',
  password text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_student_accounts_updated_at on public.student_accounts;
create trigger trg_student_accounts_updated_at
  before update on public.student_accounts
  for each row execute function public.set_updated_at();

insert into public.student_accounts (nim, nama, email, no_hp, jenjang, kampus, fakultas, prodi, password)
values
  ('220200011', 'Hanif Syaputra', 'hanifsyaputra04@gmail.com', '081298765432', 'S1', 'Kampus A', 'Fakultas Teknik', 'Teknik Informatika', '123'),
  ('241100033', 'Sulastri', 'lastribima@gmail.com', '082181339974', 'S2', 'Kampus A', 'Program Pascasarjana', 'Magister Manajemen', '123')
on conflict (nim) do nothing;

-- ----------------------------------------------------------------------------
-- 4. TABEL PLAGIARISM_SUBMISSIONS (Pengajuan Uji Turnitin, SLA, ACC & Survei)
-- ----------------------------------------------------------------------------
create table if not exists public.plagiarism_submissions (
  id text primary key,
  tanggal date not null default current_date,
  submitted_at timestamptz not null default now(),
  started_at timestamptz,
  completed_at timestamptz,
  nama_mahasiswa text not null,
  nim text not null,
  email text not null,
  no_hp text not null default '',
  jenjang text not null check (jenjang in ('S1', 'S2')),
  kampus text not null default 'Kampus A',
  fakultas text not null,
  prodi text not null,
  jenis_karya text not null,
  judul text not null,
  dosen1 text not null,
  dosen2 text not null default '',
  word_file_name text not null default '',
  word_file_url text,
  acc_file_name text not null default '',
  acc_file_url text,
  turnitin_pdf_name text not null default '',
  turnitin_pdf_url text,
  pustakawan_pemeriksa text not null default 'Rizal Taufiqurrahman, S.IP',
  kabiro_acc boolean not null default false,
  kabiro_acc_at timestamptz,
  status text not null default 'Terkirim' check (status in ('Terkirim', 'Sedang Diperiksa', 'Selesai')),
  hasil_lulus boolean,
  similarity integer check (similarity is null or (similarity >= 0 and similarity <= 100)),
  ai_score integer check (ai_score is null or (ai_score >= 0 and ai_score <= 100)),
  catatan_admin text not null default '',
  email_sent_at timestamptz,
  revision_no integer not null default 1,
  parent_ticket_id text,
  survey_rating integer check (survey_rating is null or (survey_rating >= 1 and survey_rating <= 5)),
  survey_comment text,
  survey_submitted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Migrasi aman untuk database lama yang sudah pernah menjalankan schema.sql v1
alter table public.plagiarism_submissions
  add column if not exists revision_no integer not null default 1;
alter table public.plagiarism_submissions
  add column if not exists parent_ticket_id text;

-- Perbarui prodi data demo lama jika masih memakai nama prodi non-USNI
update public.student_accounts set prodi = 'Teknik Informatika' where prodi = 'Teknik Industri';
update public.plagiarism_submissions set prodi = 'Teknik Informatika' where prodi = 'Teknik Industri';
update public.plagiarism_submissions set prodi = 'Hukum' where prodi = 'Ilmu Administrasi Negara';

create index if not exists idx_submissions_tanggal on public.plagiarism_submissions (tanggal desc);
create index if not exists idx_submissions_nim on public.plagiarism_submissions (nim);
create index if not exists idx_submissions_status on public.plagiarism_submissions (status);

drop trigger if exists trg_submissions_updated_at on public.plagiarism_submissions;
create trigger trg_submissions_updated_at
  before update on public.plagiarism_submissions
  for each row execute function public.set_updated_at();

insert into public.plagiarism_submissions (
  id, tanggal, submitted_at, started_at, completed_at,
  nama_mahasiswa, nim, email, no_hp, jenjang, kampus, fakultas, prodi,
  jenis_karya, judul, dosen1, dosen2,
  word_file_name, acc_file_name, turnitin_pdf_name,
  pustakawan_pemeriksa, kabiro_acc, kabiro_acc_at,
  status, hasil_lulus, similarity, ai_score, catatan_admin, email_sent_at,
  revision_no, parent_ticket_id,
  survey_rating, survey_comment, survey_submitted_at
)
values
  (
    'USNI-2026-1041', current_date,
    now() - interval '145 minutes', now() - interval '130 minutes', now() - interval '60 minutes',
    'Hanif Syaputra', '220200011', 'hanifsyaputra04@gmail.com', '081298765432',
    'S1', 'Kampus A', 'Fakultas Teknik', 'Teknik Informatika',
    'Proposal Skripsi',
    'Evaluasi Pengelolaan Sampah Perkotaan dan Kapasitas RDF Plant Rorotan terhadap Tonase TPST Bantargebang',
    'Dr. Ir. Dwi Ermaningish, M.Si.', 'Dr. Urip Rahmani, M.Si.',
    'Hanif_Syaputra_-_220200011_-_Proposal_Skripsi.docx', 'ACC_Pembimbing_Hanif.pdf', 'Proposal Skripsi-Hanif Syaputra.pdf',
    'Rizal Taufiqurrahman, S.IP', true, now() - interval '50 minutes',
    'Selesai', true, 36, 14,
    'Pengecekan proposal selesai (36%). Sesuai ketentuan BPPP USNI, proposal langsung dinyatakan lulus sebagai acuan penulisan.',
    now() - interval '55 minutes',
    1, null,
    5, 'Pelayanan cepat, jelas, dan sangat membantu.', now() - interval '40 minutes'
  ),
  (
    'USNI-2026-1042', current_date,
    now() - interval '210 minutes', now() - interval '195 minutes', now() - interval '105 minutes',
    'Novendra Andika Pratama', '250370003', 'novendra.andika@usni.ac.id', '082200701077',
    'S1', 'Kampus A', 'Fakultas Perikanan dan Ilmu Kelautan', 'Pemanfaatan Sumberdaya Perikanan',
    'Skripsi',
    'Pengaruh Perbedaan Daerah Penangkapan terhadap Hasil Tangkapan dan Efisiensi Bahan Bakar Kapal',
    'Dr. Ir. Dwi Ermaningish, M.Si.', '',
    'Skripsi_Novendra_250370003.docx', 'ACC_Novendra.jpg', 'Hasil_Turnitin_Novendra_34pct.pdf',
    'Nilam Cahya, S.IP', true, now() - interval '95 minutes',
    'Selesai', false, 34, 18,
    'Similarity 34% melebihi batas maksimal Program Sarjana S1 (30%). Harap diperbaiki dan dikirimkan ulang.',
    now() - interval '100 minutes',
    1, null,
    null, null, null
  ),
  (
    'USNI-2026-1043', current_date,
    now() - interval '180 minutes', now() - interval '165 minutes', now() - interval '55 minutes',
    'Rhasika Shaka Bahri', '220400035', 'rhasikabahri@gmail.com', '085692650773',
    'S1', 'Kampus A', 'Fakultas Ekonomi dan Bisnis', 'Manajemen',
    'Skripsi',
    'Pengaruh Beban Kerja dan Lingkungan Kerja terhadap Kinerja Karyawan pada Perusahaan Manufaktur',
    'Dr. Guston Sitorus, SE., M.M', '',
    'Skripsi_Rhasika_220400035.docx', 'ACC_Rhasika.pdf', 'Hasil_Turnitin_Rhasika_21pct.pdf',
    'Satrio Wibowo, S.IP', true, now() - interval '45 minutes',
    'Selesai', true, 21, 12,
    'Lolos uji Turnitin sesuai SK Rektor No. 044/SK/R-USNI/VIII/2026 (maksimal 30%).',
    now() - interval '50 minutes',
    1, null,
    5, 'Proses pemeriksaan sangat cepat dan transparan.', now() - interval '30 minutes'
  ),
  (
    'USNI-2026-1044', current_date,
    now() - interval '95 minutes', now() - interval '80 minutes', now() - interval '15 minutes',
    'Sulastri', '241100033', 'lastribima@gmail.com', '082181339974',
    'S2', 'Kampus A', 'Program Pascasarjana', 'Magister Manajemen',
    'Tesis',
    'Pengaruh Digitalisasi Layanan dan Kepuasan Nasabah terhadap Loyalitas Perbankan Syariah',
    'Dr. Arifin Siagian, SE., MM.', 'Dr. Febri Nurul Huda, S.IP., MM.',
    'Tesis_Sulastri_241100033.docx', 'ACC_Tesis_Sulastri.pdf', 'Hasil_Turnitin_Sulastri_16pct.pdf',
    'Febri Nurul Huda, S.IP, MM.', false, null,
    'Selesai', true, 16, 9,
    'Lolos uji Turnitin Program Magister S2 sesuai SK Rektor No. 044/SK/R-USNI/VIII/2026 (maksimal 20%).',
    now() - interval '12 minutes',
    1, null,
    null, null, null
  ),
  (
    'USNI-2026-1045', current_date,
    now() - interval '25 minutes', null, null,
    'Shakila Mutia Kamal', '221200012', 'shilmutia@gmail.com', '085694557493',
    'S1', 'Kampus B', 'Fakultas Ilmu Sosial dan Ilmu Politik', 'Hukum',
    'Proposal Skripsi',
    'Kebijakan Hukum Pidana dan Tata Kelola Pelayanan Publik di Tingkat Daerah',
    'Burhanudin Yusuf, S.H., M.H.', '',
    'Proposal_Shakila_221200012.docx', 'ACC_Shakila.pdf', '',
    'Eki, S.SI', false, null,
    'Terkirim', null, null, null, '', null,
    1, null,
    null, null, null
  )
on conflict (id) do nothing;

-- ----------------------------------------------------------------------------
-- 5. ROW LEVEL SECURITY (RLS)
-- ----------------------------------------------------------------------------
alter table public.staff_users enable row level security;
alter table public.student_accounts enable row level security;
alter table public.plagiarism_submissions enable row level security;

drop policy if exists "staff_users_all_access" on public.staff_users;
create policy "staff_users_all_access"
  on public.staff_users for all
  to anon, authenticated
  using (true)
  with check (true);

drop policy if exists "student_accounts_all_access" on public.student_accounts;
create policy "student_accounts_all_access"
  on public.student_accounts for all
  to anon, authenticated
  using (true)
  with check (true);

drop policy if exists "plagiarism_submissions_all_access" on public.plagiarism_submissions;
create policy "plagiarism_submissions_all_access"
  on public.plagiarism_submissions for all
  to anon, authenticated
  using (true)
  with check (true);

-- ----------------------------------------------------------------------------
-- 6. SUPABASE STORAGE BUCKET (Naskah Word, Bukti ACC, & PDF Hasil Turnitin)
-- ----------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'plagiarism-files',
  'plagiarism-files',
  true,
  20971520,
  array[
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/pdf',
    'image/png',
    'image/jpeg',
    'image/webp'
  ]
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "plagiarism_files_public_read" on storage.objects;
create policy "plagiarism_files_public_read"
  on storage.objects for select
  to public
  using (bucket_id = 'plagiarism-files');

drop policy if exists "plagiarism_files_anon_insert" on storage.objects;
create policy "plagiarism_files_anon_insert"
  on storage.objects for insert
  to anon, authenticated
  with check (bucket_id = 'plagiarism-files');

drop policy if exists "plagiarism_files_anon_update" on storage.objects;
create policy "plagiarism_files_anon_update"
  on storage.objects for update
  to anon, authenticated
  using (bucket_id = 'plagiarism-files')
  with check (bucket_id = 'plagiarism-files');

drop policy if exists "plagiarism_files_anon_delete" on storage.objects;
create policy "plagiarism_files_anon_delete"
  on storage.objects for delete
  to anon, authenticated
  using (bucket_id = 'plagiarism-files');

notify pgrst, 'reload schema';
