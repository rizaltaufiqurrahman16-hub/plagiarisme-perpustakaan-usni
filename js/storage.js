/**
 * Layer Penyimpanan Data Terpadu (Supabase Online + Fallback Mode Lokal)
 * - Verifikasi login mahasiswa & staf langsung via query terfilter (tidak menarik seluruh akun ke browser).
 * - Mendukung ganti password, hapus tiket, upload file ke Storage bucket, & penanda revisi.
 */
window.BPPP = window.BPPP || {};

window.BPPP.Storage = (function () {
  let supabaseClient = null;
  let activeConfig = null;

  function isOnline() {
    return Boolean(supabaseClient);
  }

  function isManagedEnv() {
    return Boolean(activeConfig && activeConfig.source === "vercel-env");
  }

  function getActiveConfig() {
    return activeConfig;
  }

  function fromDbAccount(row) {
    return {
      nim: row.nim,
      nama: row.nama,
      email: row.email,
      noHp: row.no_hp || "",
      jenjang: row.jenjang || "S1",
      kampus: row.kampus || "Kampus A",
      fakultas: row.fakultas || "Fakultas Teknik",
      prodi: row.prodi || "Teknik Informatika",
    };
  }

  function toDbAccount(acc) {
    return {
      nim: acc.nim,
      nama: acc.nama,
      email: acc.email,
      no_hp: acc.noHp || "",
      jenjang: acc.jenjang || "S1",
      kampus: acc.kampus || "Kampus A",
      fakultas: acc.fakultas,
      prodi: acc.prodi,
      password: acc.password,
    };
  }

  function fromDbSubmission(row) {
    return {
      id: row.id,
      tanggal: row.tanggal,
      submittedAt: row.submitted_at,
      startedAt: row.started_at,
      completedAt: row.completed_at,
      namaMahasiswa: row.nama_mahasiswa,
      nim: row.nim,
      email: row.email,
      noHp: row.no_hp || "",
      jenjang: row.jenjang,
      kampus: row.kampus || "Kampus A",
      fakultas: row.fakultas,
      prodi: row.prodi,
      jenisKarya: row.jenis_karya,
      judul: row.judul,
      dosen1: row.dosen1,
      dosen2: row.dosen2 || "",
      wordFileName: row.word_file_name || "",
      wordFileUrl: row.word_file_url || null,
      accFileName: row.acc_file_name || "",
      accFileUrl: row.acc_file_url || null,
      turnitinPdfName: row.turnitin_pdf_name || "",
      turnitinPdfUrl: row.turnitin_pdf_url || null,
      pustakawanPemeriksa:
        row.pustakawan_pemeriksa || window.BPPP.PUSTAKAWAN_PEMERIKSA[4],
      kabiroAcc: Boolean(row.kabiro_acc),
      kabiroAccAt: row.kabiro_acc_at || null,
      status: row.status || "Terkirim",
      hasilLulus:
        row.hasil_lulus === null || row.hasil_lulus === undefined
          ? null
          : Boolean(row.hasil_lulus),
      similarity:
        row.similarity === null || row.similarity === undefined
          ? null
          : Number(row.similarity),
      aiScore:
        row.ai_score === null || row.ai_score === undefined
          ? null
          : Number(row.ai_score),
      catatanAdmin: row.catatan_admin || "",
      emailSentAt: row.email_sent_at || null,
      revisionNo: Number(row.revision_no || 1),
      parentTicketId: row.parent_ticket_id || null,
      survey: row.survey_rating
        ? {
            rating: Number(row.survey_rating),
            comment: row.survey_comment || "",
            submittedAt: row.survey_submitted_at || null,
          }
        : null,
    };
  }

  function toDbSubmission(item) {
    return {
      id: item.id,
      tanggal: item.tanggal,
      submitted_at: item.submittedAt,
      started_at: item.startedAt || null,
      completed_at: item.completedAt || null,
      nama_mahasiswa: item.namaMahasiswa,
      nim: item.nim,
      email: item.email,
      no_hp: item.noHp || "",
      jenjang: item.jenjang,
      kampus: item.kampus || "Kampus A",
      fakultas: item.fakultas,
      prodi: item.prodi,
      jenis_karya: item.jenisKarya,
      judul: item.judul,
      dosen1: item.dosen1,
      dosen2: item.dosen2 || "",
      word_file_name: item.wordFileName || "",
      word_file_url: item.wordFileUrl || null,
      acc_file_name: item.accFileName || "",
      acc_file_url: item.accFileUrl || null,
      turnitin_pdf_name: item.turnitinPdfName || "",
      turnitin_pdf_url: item.turnitinPdfUrl || null,
      pustakawan_pemeriksa: item.pustakawanPemeriksa || "",
      kabiro_acc: Boolean(item.kabiroAcc),
      kabiro_acc_at: item.kabiroAccAt || null,
      status: item.status,
      hasil_lulus: item.hasilLulus,
      similarity: item.similarity,
      ai_score: item.aiScore,
      catatan_admin: item.catatanAdmin || "",
      email_sent_at: item.emailSentAt || null,
      revision_no: Number(item.revisionNo || 1),
      parent_ticket_id: item.parentTicketId || null,
      survey_rating: item.survey ? Number(item.survey.rating) : null,
      survey_comment: item.survey ? item.survey.comment || "" : null,
      survey_submitted_at: item.survey ? item.survey.submittedAt || null : null,
    };
  }

  async function init() {
    supabaseClient = null;
    activeConfig = null;
    const cfg = await window.BPPP.resolveSupabaseConfig();
    if (
      cfg &&
      cfg.url &&
      cfg.anonKey &&
      window.supabase &&
      window.supabase.createClient
    ) {
      try {
        const client = window.supabase.createClient(cfg.url, cfg.anonKey);
        const { error } = await client
          .from("plagiarism_submissions")
          .select("id")
          .limit(1);
        if (!error) {
          supabaseClient = client;
          activeConfig = cfg;
          return { online: true, config: cfg };
        }
        console.warn("Supabase check failed, fallback to local mode:", error.message);
      } catch (err) {
        console.warn("Supabase init failed, fallback to local mode:", err);
      }
    }
    return { online: false, config: cfg };
  }

  function loadLocalAccounts() {
    try {
      const saved = localStorage.getItem(window.BPPP.KEYS.ACCOUNTS);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (e) {
      console.error(e);
    }
    return window.BPPP.INITIAL_STUDENT_ACCOUNTS.slice();
  }

  function saveLocalAccounts(list) {
    try {
      localStorage.setItem(window.BPPP.KEYS.ACCOUNTS, JSON.stringify(list));
    } catch (e) {
      console.error(e);
    }
  }

  function loadLocalSubmissions() {
    try {
      const saved = localStorage.getItem(window.BPPP.KEYS.SUBMISSIONS);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (e) {
      console.error(e);
    }
    return window.BPPP.getInitialSubmissions(window.BPPP.Utils.todayStr());
  }

  function saveLocalSubmissions(list) {
    try {
      localStorage.setItem(window.BPPP.KEYS.SUBMISSIONS, JSON.stringify(list));
    } catch (e) {
      console.error(e);
    }
  }

  // Hitung jumlah antrean belum selesai (aman ditampilkan di badge header tanpa muat semua data)
  async function fetchPendingCount() {
    if (supabaseClient) {
      const { count, error } = await supabaseClient
        .from("plagiarism_submissions")
        .select("id", { count: "exact", head: true })
        .neq("status", "Selesai");
      if (!error && typeof count === "number") return count;
    }
    return loadLocalSubmissions().filter((s) => s.status !== "Selesai").length;
  }

  // Ambil pengajuan khusus NIM mahasiswa yang sedang login (privasi terjaga)
  async function fetchStudentSubmissions(nim) {
    if (!nim) return [];
    if (supabaseClient) {
      const { data, error } = await supabaseClient
        .from("plagiarism_submissions")
        .select("*")
        .eq("nim", nim)
        .order("submitted_at", { ascending: false });
      if (!error) return (data || []).map(fromDbSubmission);
    }
    return loadLocalSubmissions().filter((s) => s.nim === nim);
  }

  // Ambil seluruh pengajuan (khusus saat Staf Pustakawan / Kabiro login)
  async function fetchAllSubmissions() {
    if (supabaseClient) {
      const { data, error } = await supabaseClient
        .from("plagiarism_submissions")
        .select("*")
        .order("submitted_at", { ascending: false });
      if (!error) return (data || []).map(fromDbSubmission);
    }
    return loadLocalSubmissions();
  }

  // Login mahasiswa langsung verifikasi ke 1 baris NIM (tidak memuat semua akun ke browser)
  async function verifyStudentLogin(nim, password) {
    const cleanNim = String(nim || "").trim();
    const pass = String(password || "");
    if (!cleanNim || !pass) return null;

    if (supabaseClient) {
      const { data, error } = await supabaseClient
        .from("student_accounts")
        .select("nim, nama, email, no_hp, jenjang, kampus, fakultas, prodi")
        .eq("nim", cleanNim)
        .eq("password", pass)
        .maybeSingle();
      if (!error && data) return fromDbAccount(data);
      if (!error && !data) return null;
    }

    const found = loadLocalAccounts().find(
      (acc) => acc.nim === cleanNim && acc.password === pass
    );
    if (!found) return null;
    const { password: _hidden, ...safeAcc } = found;
    return safeAcc;
  }

  async function registerStudentAccount(account) {
    if (supabaseClient) {
      const { data: existing } = await supabaseClient
        .from("student_accounts")
        .select("nim")
        .eq("nim", account.nim)
        .maybeSingle();
      if (existing) {
        throw new Error(
          "NIM tersebut sudah terdaftar. Silakan masuk melalui tab Login."
        );
      }
      const { error } = await supabaseClient
        .from("student_accounts")
        .insert(toDbAccount(account));
      if (error) throw new Error(error.message);
      const { password: _hidden, ...safeAcc } = account;
      return safeAcc;
    }

    const list = loadLocalAccounts();
    if (list.some((acc) => acc.nim === account.nim)) {
      throw new Error(
        "NIM tersebut sudah terdaftar. Silakan masuk melalui tab Login."
      );
    }
    saveLocalAccounts([account, ...list]);
    const { password: _hidden, ...safeAcc } = account;
    return safeAcc;
  }

  async function changeStudentPassword(nim, oldPassword, newPassword) {
    if (supabaseClient) {
      const { data, error: checkErr } = await supabaseClient
        .from("student_accounts")
        .select("nim")
        .eq("nim", nim)
        .eq("password", oldPassword)
        .maybeSingle();
      if (checkErr || !data) {
        throw new Error("Password lama tidak sesuai.");
      }
      const { error } = await supabaseClient
        .from("student_accounts")
        .update({ password: newPassword })
        .eq("nim", nim);
      if (error) throw new Error(error.message);
      return true;
    }

    const list = loadLocalAccounts();
    const idx = list.findIndex(
      (a) => a.nim === nim && a.password === oldPassword
    );
    if (idx < 0) throw new Error("Password lama tidak sesuai.");
    list[idx] = { ...list[idx], password: newPassword };
    saveLocalAccounts(list);
    return true;
  }

  async function verifyStaffLogin(username, password) {
    const u = String(username || "").trim().toLowerCase();
    const p = String(password || "").trim();

    if (supabaseClient) {
      const { data, error } = await supabaseClient
        .from("staff_users")
        .select("username, full_name, role, is_active")
        .eq("username", u)
        .eq("password", p)
        .eq("is_active", true)
        .maybeSingle();
      if (!error && data) {
        return {
          username: data.username,
          role: data.role,
          fullName: data.full_name,
        };
      }
      if (!error && !data) {
        return null;
      }
    }

    if (u === "admin" && p === "admin") {
      return {
        username: "admin",
        role: "pustakawan",
        fullName: "Staf Pustakawan BPPP USNI",
      };
    }
    if (u === "kabiro" && p === "kabiro") {
      return {
        username: "kabiro",
        role: "kabiro",
        fullName: "Febri Nurul Huda, S.IP, MM.",
      };
    }
    return null;
  }

  async function changeStaffPassword(username, oldPassword, newPassword) {
    const u = String(username || "").trim().toLowerCase();
    if (!supabaseClient) {
      throw new Error(
        "Penggantian password staf memerlukan koneksi Supabase Online."
      );
    }
    const { data, error: checkErr } = await supabaseClient
      .from("staff_users")
      .select("id")
      .eq("username", u)
      .eq("password", oldPassword)
      .maybeSingle();
    if (checkErr || !data) {
      throw new Error("Password lama tidak sesuai.");
    }
    const { error } = await supabaseClient
      .from("staff_users")
      .update({ password: newPassword })
      .eq("username", u);
    if (error) throw new Error(error.message);
    return true;
  }

  async function uploadFile(folder, ticketId, file) {
    if (!file) return { name: "", url: null };
    if (supabaseClient) {
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
      const path = `${folder}/${ticketId}_${Date.now()}_${safeName}`;
      const { error } = await supabaseClient.storage
        .from(window.BPPP.STORAGE_BUCKET)
        .upload(path, file, { upsert: true });
      if (!error) {
        const { data } = supabaseClient.storage
          .from(window.BPPP.STORAGE_BUCKET)
          .getPublicUrl(path);
        return { name: file.name, url: data ? data.publicUrl : null };
      }
      console.warn("Storage upload error, using local blob URL:", error.message);
    }
    return { name: file.name, url: URL.createObjectURL(file) };
  }

  async function insertSubmission(submission, currentSubmissions) {
    if (supabaseClient) {
      const payload = toDbSubmission(submission);
      let { error } = await supabaseClient
        .from("plagiarism_submissions")
        .insert(payload);
      // Fallback jika kolom revision_no / parent_ticket_id belum dimigrasi di DB lama
      if (error && /revision_no|parent_ticket_id/i.test(error.message)) {
        delete payload.revision_no;
        delete payload.parent_ticket_id;
        ({ error } = await supabaseClient
          .from("plagiarism_submissions")
          .insert(payload));
      }
      if (error) throw new Error(error.message);
    } else {
      const localAll = loadLocalSubmissions();
      saveLocalSubmissions([submission, ...localAll]);
    }
    return [submission, ...currentSubmissions];
  }

  async function updateSubmission(updatedItem, currentSubmissions) {
    if (supabaseClient) {
      const payload = toDbSubmission(updatedItem);
      delete payload.id;
      let { error } = await supabaseClient
        .from("plagiarism_submissions")
        .update(payload)
        .eq("id", updatedItem.id);
      if (error && /revision_no|parent_ticket_id/i.test(error.message)) {
        delete payload.revision_no;
        delete payload.parent_ticket_id;
        ({ error } = await supabaseClient
          .from("plagiarism_submissions")
          .update(payload)
          .eq("id", updatedItem.id));
      }
      if (error) throw new Error(error.message);
    } else {
      const localAll = loadLocalSubmissions().map((s) =>
        s.id === updatedItem.id ? updatedItem : s
      );
      saveLocalSubmissions(localAll);
    }
    return currentSubmissions.map((s) =>
      s.id === updatedItem.id ? updatedItem : s
    );
  }

  async function deleteSubmission(id, currentSubmissions) {
    if (supabaseClient) {
      const { error } = await supabaseClient
        .from("plagiarism_submissions")
        .delete()
        .eq("id", id);
      if (error) throw new Error(error.message);
    } else {
      const localAll = loadLocalSubmissions().filter((s) => s.id !== id);
      saveLocalSubmissions(localAll);
    }
    return currentSubmissions.filter((s) => s.id !== id);
  }

  function saveStudentSession(student) {
    try {
      if (!student) {
        localStorage.removeItem(window.BPPP.KEYS.STUDENT_SESSION);
      } else {
        const { password: _hidden, ...safe } = student;
        localStorage.setItem(
          window.BPPP.KEYS.STUDENT_SESSION,
          JSON.stringify(safe)
        );
      }
    } catch (e) {
      console.error(e);
    }
  }

  function getStudentSession() {
    try {
      const raw = localStorage.getItem(window.BPPP.KEYS.STUDENT_SESSION);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  function saveStaffSession(sessionObj) {
    try {
      if (!sessionObj) {
        localStorage.removeItem(window.BPPP.KEYS.STAFF_SESSION);
      } else {
        localStorage.setItem(
          window.BPPP.KEYS.STAFF_SESSION,
          JSON.stringify(sessionObj)
        );
      }
    } catch (e) {
      console.error(e);
    }
  }

  function getStaffSession() {
    try {
      const raw = localStorage.getItem(window.BPPP.KEYS.STAFF_SESSION);
      if (!raw) return null;
      if (raw === "pustakawan") {
        return { username: "admin", role: "pustakawan", fullName: "Staf Pustakawan BPPP USNI" };
      }
      if (raw === "kabiro") {
        return { username: "kabiro", role: "kabiro", fullName: "Febri Nurul Huda, S.IP, MM." };
      }
      const parsed = JSON.parse(raw);
      if (parsed && (parsed.role === "pustakawan" || parsed.role === "kabiro")) {
        return parsed;
      }
      return null;
    } catch {
      return null;
    }
  }

  return {
    init,
    isOnline,
    isManagedEnv,
    getActiveConfig,
    fetchPendingCount,
    fetchStudentSubmissions,
    fetchAllSubmissions,
    verifyStudentLogin,
    registerStudentAccount,
    changeStudentPassword,
    verifyStaffLogin,
    changeStaffPassword,
    uploadFile,
    insertSubmission,
    updateSubmission,
    deleteSubmission,
    saveStudentSession,
    getStudentSession,
    saveStaffSession,
    getStaffSession,
  };
})();
