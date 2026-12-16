/**
 * Konfigurasi Aplikasi & Supabase — Layanan Pengecekan Plagiarisme (Turnitin) BPPP USNI
 * Regulasi: SK Rektor USNI Nomor 044/SK/R-USNI/VIII/2026
 *
 * Cara mengisi koneksi Supabase (pilih salah satu):
 * 1. (Disarankan untuk Vercel) Set Environment Variables di Vercel:
 *    - SUPABASE_URL (atau NEXT_PUBLIC_SUPABASE_URL)
 *    - SUPABASE_ANON_KEY (atau NEXT_PUBLIC_SUPABASE_ANON_KEY)
 *    Endpoint /api/config akan membacanya otomatis.
 * 2. Atau isi langsung `url` dan `anonKey` di bawah ini sebelum push ke GitHub.
 * 3. Atau masukkan melalui tombol "Koneksi Database" di pojok kanan atas aplikasi.
 *
 * Catatan: Jika Supabase belum dikonfigurasi, aplikasi otomatis berjalan dalam
 * Mode Lokal (localStorage) sehingga langsung dapat diuji secara offline.
 */
window.SUPABASE_CONFIG = {
  url: "",
  anonKey: "",
};

window.BPPP = window.BPPP || {};

window.BPPP.KEYS = {
  SUBMISSIONS: "bppp_usni_plagiarism_submissions_v3",
  ACCOUNTS: "bppp_usni_student_accounts_v1",
  STUDENT_SESSION: "bppp_usni_active_student_v1",
  STAFF_SESSION: "bppp_usni_active_staff_role_v1",
  SUPABASE_CFG: "bppp_usni_supabase_config_v1",
};

window.BPPP.STORAGE_BUCKET = "plagiarism-files";

window.BPPP.PUSTAKAWAN_PEMERIKSA = [
  "Febri Nurul Huda, S.IP, MM.",
  "Nilam Cahya, S.IP",
  "Satrio Wibowo, S.IP",
  "Eki, S.SI",
  "Rizal Taufiqurrahman, S.IP",
];

window.BPPP.FAKULTAS_PRODI = {
  "Fakultas Teknik": [
    "Teknik Industri",
    "Teknik Informatika",
    "Sistem Informasi",
    "Teknik Elektro",
    "Teknik Mesin",
  ],
  "Fakultas Perikanan dan Ilmu Kelautan": [
    "Pemanfaatan Sumberdaya Perikanan",
    "Budidaya Perairan",
    "Ilmu Kelautan",
  ],
  "Fakultas Ekonomi dan Bisnis": [
    "Manajemen",
    "Akuntansi",
    "Ekonomi Pembangunan",
  ],
  "Fakultas Ilmu Sosial dan Ilmu Politik": [
    "Ilmu Komunikasi",
    "Ilmu Hubungan Internasional",
    "Ilmu Administrasi Negara",
  ],
  "Program Pascasarjana": [
    "Magister Manajemen",
    "Magister Ilmu Komunikasi",
  ],
};

window.BPPP.INITIAL_STUDENT_ACCOUNTS = [
  {
    nim: "220200011",
    nama: "Hanif Syaputra",
    email: "hanifsyaputra04@gmail.com",
    noHp: "081298765432",
    jenjang: "S1",
    kampus: "Kampus A",
    fakultas: "Fakultas Teknik",
    prodi: "Teknik Industri",
    password: "123",
  },
  {
    nim: "241100033",
    nama: "Sulastri",
    email: "lastribima@gmail.com",
    noHp: "082181339974",
    jenjang: "S2",
    kampus: "Kampus A",
    fakultas: "Program Pascasarjana",
    prodi: "Magister Manajemen",
    password: "123",
  },
];

window.BPPP.getInitialSubmissions = function (todayDateStr) {
  const now = Date.now();
  return [
    {
      id: "USNI-2026-1041",
      tanggal: todayDateStr,
      submittedAt: new Date(now - 1000 * 60 * 145).toISOString(),
      startedAt: new Date(now - 1000 * 60 * 130).toISOString(),
      completedAt: new Date(now - 1000 * 60 * 60).toISOString(),
      namaMahasiswa: "Hanif Syaputra",
      nim: "220200011",
      email: "hanifsyaputra04@gmail.com",
      noHp: "081298765432",
      jenjang: "S1",
      kampus: "Kampus A",
      fakultas: "Fakultas Teknik",
      prodi: "Teknik Industri",
      jenisKarya: "Proposal Skripsi",
      judul:
        "Evaluasi Pengelolaan Sampah Perkotaan dan Kapasitas RDF Plant Rorotan terhadap Tonase TPST Bantargebang",
      dosen1: "Dr. Ir. Dwi Ermaningish, M.Si.",
      dosen2: "Dr. Urip Rahmani, M.Si.",
      wordFileName: "Hanif_Syaputra_-_220200011_-_Proposal_Skripsi.docx",
      wordFileUrl: null,
      accFileName: "ACC_Pembimbing_Hanif.pdf",
      accFileUrl: null,
      turnitinPdfName: "Proposal Skripsi-Hanif Syaputra.pdf",
      turnitinPdfUrl: null,
      pustakawanPemeriksa: "Rizal Taufiqurrahman, S.IP",
      kabiroAcc: true,
      kabiroAccAt: new Date(now - 1000 * 60 * 50).toISOString(),
      status: "Selesai",
      hasilLulus: true,
      similarity: 36,
      aiScore: 14,
      catatanAdmin:
        "Pengecekan proposal selesai (36%). Sesuai ketentuan BPPP USNI, proposal langsung dinyatakan lulus sebagai acuan penulisan.",
      emailSentAt: new Date(now - 1000 * 60 * 55).toISOString(),
      survey: {
        rating: 5,
        comment: "Pelayanan cepat, jelas, dan sangat membantu.",
        submittedAt: new Date(now - 1000 * 60 * 40).toISOString(),
      },
    },
    {
      id: "USNI-2026-1042",
      tanggal: todayDateStr,
      submittedAt: new Date(now - 1000 * 60 * 210).toISOString(),
      startedAt: new Date(now - 1000 * 60 * 195).toISOString(),
      completedAt: new Date(now - 1000 * 60 * 105).toISOString(),
      namaMahasiswa: "Novendra Andika Pratama",
      nim: "250370003",
      email: "novendra.andika@usni.ac.id",
      noHp: "082200701077",
      jenjang: "S1",
      kampus: "Kampus A",
      fakultas: "Fakultas Perikanan dan Ilmu Kelautan",
      prodi: "Pemanfaatan Sumberdaya Perikanan",
      jenisKarya: "Skripsi",
      judul:
        "Pengaruh Perbedaan Daerah Penangkapan terhadap Hasil Tangkapan dan Efisiensi Bahan Bakar Kapal",
      dosen1: "Dr. Ir. Dwi Ermaningish, M.Si.",
      dosen2: "",
      wordFileName: "Skripsi_Novendra_250370003.docx",
      wordFileUrl: null,
      accFileName: "ACC_Novendra.jpg",
      accFileUrl: null,
      turnitinPdfName: "Hasil_Turnitin_Novendra_34pct.pdf",
      turnitinPdfUrl: null,
      pustakawanPemeriksa: "Nilam Cahya, S.IP",
      kabiroAcc: true,
      kabiroAccAt: new Date(now - 1000 * 60 * 95).toISOString(),
      status: "Selesai",
      hasilLulus: false,
      similarity: 34,
      aiScore: 18,
      catatanAdmin:
        "Similarity 34% melebihi batas maksimal Program Sarjana S1 (30%). Harap diperbaiki dan dikirimkan ulang.",
      emailSentAt: new Date(now - 1000 * 60 * 100).toISOString(),
      survey: null,
    },
    {
      id: "USNI-2026-1043",
      tanggal: todayDateStr,
      submittedAt: new Date(now - 1000 * 60 * 180).toISOString(),
      startedAt: new Date(now - 1000 * 60 * 165).toISOString(),
      completedAt: new Date(now - 1000 * 60 * 55).toISOString(),
      namaMahasiswa: "Rhasika Shaka Bahri",
      nim: "220400035",
      email: "rhasikabahri@gmail.com",
      noHp: "085692650773",
      jenjang: "S1",
      kampus: "Kampus A",
      fakultas: "Fakultas Ekonomi dan Bisnis",
      prodi: "Manajemen",
      jenisKarya: "Skripsi",
      judul:
        "Pengaruh Beban Kerja dan Lingkungan Kerja terhadap Kinerja Karyawan pada Perusahaan Manufaktur",
      dosen1: "Dr. Guston Sitorus, SE., M.M",
      dosen2: "",
      wordFileName: "Skripsi_Rhasika_220400035.docx",
      wordFileUrl: null,
      accFileName: "ACC_Rhasika.pdf",
      accFileUrl: null,
      turnitinPdfName: "Hasil_Turnitin_Rhasika_21pct.pdf",
      turnitinPdfUrl: null,
      pustakawanPemeriksa: "Satrio Wibowo, S.IP",
      kabiroAcc: true,
      kabiroAccAt: new Date(now - 1000 * 60 * 45).toISOString(),
      status: "Selesai",
      hasilLulus: true,
      similarity: 21,
      aiScore: 12,
      catatanAdmin:
        "Lolos uji Turnitin sesuai SK Rektor No. 044/SK/R-USNI/VIII/2026 (maksimal 30%).",
      emailSentAt: new Date(now - 1000 * 60 * 50).toISOString(),
      survey: {
        rating: 5,
        comment: "Proses pemeriksaan sangat cepat dan transparan.",
        submittedAt: new Date(now - 1000 * 60 * 30).toISOString(),
      },
    },
    {
      id: "USNI-2026-1044",
      tanggal: todayDateStr,
      submittedAt: new Date(now - 1000 * 60 * 95).toISOString(),
      startedAt: new Date(now - 1000 * 60 * 80).toISOString(),
      completedAt: new Date(now - 1000 * 60 * 15).toISOString(),
      namaMahasiswa: "Sulastri",
      nim: "241100033",
      email: "lastribima@gmail.com",
      noHp: "082181339974",
      jenjang: "S2",
      kampus: "Kampus A",
      fakultas: "Program Pascasarjana",
      prodi: "Magister Manajemen",
      jenisKarya: "Tesis",
      judul:
        "Pengaruh Digitalisasi Layanan dan Kepuasan Nasabah terhadap Loyalitas Perbankan Syariah",
      dosen1: "Dr. Arifin Siagian, SE., MM.",
      dosen2: "Dr. Febri Nurul Huda, S.IP., MM.",
      wordFileName: "Tesis_Sulastri_241100033.docx",
      wordFileUrl: null,
      accFileName: "ACC_Tesis_Sulastri.pdf",
      accFileUrl: null,
      turnitinPdfName: "Hasil_Turnitin_Sulastri_16pct.pdf",
      turnitinPdfUrl: null,
      pustakawanPemeriksa: "Febri Nurul Huda, S.IP, MM.",
      kabiroAcc: false,
      kabiroAccAt: null,
      status: "Selesai",
      hasilLulus: true,
      similarity: 16,
      aiScore: 9,
      catatanAdmin:
        "Lolos uji Turnitin Program Magister S2 sesuai SK Rektor No. 044/SK/R-USNI/VIII/2026 (maksimal 20%).",
      emailSentAt: new Date(now - 1000 * 60 * 12).toISOString(),
      survey: null,
    },
    {
      id: "USNI-2026-1045",
      tanggal: todayDateStr,
      submittedAt: new Date(now - 1000 * 60 * 25).toISOString(),
      startedAt: null,
      completedAt: null,
      namaMahasiswa: "Shakila Mutia Kamal",
      nim: "221200012",
      email: "shilmutia@gmail.com",
      noHp: "085694557493",
      jenjang: "S1",
      kampus: "Kampus B",
      fakultas: "Fakultas Ilmu Sosial dan Ilmu Politik",
      prodi: "Ilmu Administrasi Negara",
      jenisKarya: "Proposal Skripsi",
      judul:
        "Kebijakan Hukum Pidana dan Tata Kelola Pelayanan Publik di Tingkat Daerah",
      dosen1: "Burhanudin Yusuf, S.H., M.H.",
      dosen2: "",
      wordFileName: "Proposal_Shakila_221200012.docx",
      wordFileUrl: null,
      accFileName: "ACC_Shakila.pdf",
      accFileUrl: null,
      turnitinPdfName: "",
      turnitinPdfUrl: null,
      pustakawanPemeriksa: "Eki, S.SI",
      kabiroAcc: false,
      kabiroAccAt: null,
      status: "Terkirim",
      hasilLulus: null,
      similarity: null,
      aiScore: null,
      catatanAdmin: "",
      emailSentAt: null,
      survey: null,
    },
  ];
};

window.BPPP.saveLocalSupabaseConfig = function (url, anonKey) {
  localStorage.setItem(
    window.BPPP.KEYS.SUPABASE_CFG,
    JSON.stringify({
      url: String(url || "").trim(),
      anonKey: String(anonKey || "").trim(),
    })
  );
};

window.BPPP.clearLocalSupabaseConfig = function () {
  try {
    localStorage.removeItem(window.BPPP.KEYS.SUPABASE_CFG);
  } catch {
    // Abaikan
  }
};

window.BPPP.getLocalSupabaseConfig = function () {
  try {
    const raw = localStorage.getItem(window.BPPP.KEYS.SUPABASE_CFG);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && parsed.url && parsed.anonKey) {
      return {
        url: String(parsed.url).trim(),
        anonKey: String(parsed.anonKey).trim(),
      };
    }
  } catch {
    // Abaikan
  }
  return null;
};

/**
 * Resolusi konfigurasi Supabase dengan urutan prioritas:
 * 1. window.SUPABASE_CONFIG (diisi manual di js/config.js)
 * 2. /api/config (Environment Variables Vercel)
 * 3. localStorage (disimpan dari modal Koneksi Database)
 */
window.BPPP.resolveSupabaseConfig = async function () {
  const inlineUrl = String(window.SUPABASE_CONFIG.url || "").trim();
  const inlineKey = String(window.SUPABASE_CONFIG.anonKey || "").trim();
  if (inlineUrl && inlineKey) {
    return { url: inlineUrl, anonKey: inlineKey, source: "config.js" };
  }

  if (
    window.location.protocol === "http:" ||
    window.location.protocol === "https:"
  ) {
    try {
      const res = await fetch("/api/config", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        if (data && data.url && data.anonKey) {
          return {
            url: String(data.url).trim(),
            anonKey: String(data.anonKey).trim(),
            source: "vercel-env",
          };
        }
      }
    } catch {
      // Tidak ada endpoint /api/config (mis. dibuka lokal) -> lanjut ke localStorage
    }
  }

  const localCfg = window.BPPP.getLocalSupabaseConfig();
  if (localCfg) {
    return { url: localCfg.url, anonKey: localCfg.anonKey, source: "local" };
  }

  return null;
};
