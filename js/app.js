/**
 * Controller Utama Aplikasi Layanan Pengecekan Plagiarisme (Turnitin) — BPPP USNI
 * HTML + CSS + JavaScript murni (tanpa build step), siap Supabase & Vercel.
 */
(function () {
  const U = window.BPPP.Utils;
  const Store = window.BPPP.Storage;
  const Exp = window.BPPP.Export;

  const state = {
    roleView: "mahasiswa", // 'mahasiswa' | 'pustakawan'
    authTab: "login", // 'login' | 'register'
    studentSubTab: "ajukan", // 'ajukan' | 'progres'
    adminTab: "proposal", // 'proposal' | 'skripsi' | 'tesis' | 'laporan'
    reportMode: "daily", // 'daily' | 'all'
    reportDate: U.todayStr(),
    activePustakawanActor: window.BPPP.PUSTAKAWAN_PEMERIKSA[4],
    filterPemeriksa: "ALL",
    queueSearch: "",
    loggedInStudent: Store.getStudentSession(),
    staffRole: Store.getStaffSession(), // 'pustakawan' | 'kabiro' | null
    accounts: [],
    submissions: [],
    selectedKarya: "Proposal Skripsi",
    selectedJenjang: "S1",
    pendingWordFile: null,
    pendingAccFile: null,
    prefillAccFileName: "",
    prefillAccFileUrl: null,
    surveyDrafts: {},
    verifyItemId: null,
    verifyPdfFile: null,
    emailItemId: null,
  };

  const el = (id) => document.getElementById(id);

  function showToast(msg) {
    const toast = el("globalToast");
    toast.textContent = msg;
    toast.classList.remove("hidden");
    clearTimeout(showToast._timer);
    showToast._timer = setTimeout(() => toast.classList.add("hidden"), 3000);
  }

  function populateSelect(selectEl, options, selectedValue) {
    selectEl.innerHTML = options
      .map(
        (opt) =>
          `<option value="${U.escapeHtml(opt.value)}"${
            opt.value === selectedValue ? " selected" : ""
          }>${U.escapeHtml(opt.label)}</option>`
      )
      .join("");
  }

  function populateFakultasProdi(fakSelect, prodiSelect, selectedFak, selectedProdi) {
    const fakKeys = Object.keys(window.BPPP.FAKULTAS_PRODI);
    const activeFak = fakKeys.includes(selectedFak) ? selectedFak : fakKeys[0];
    populateSelect(
      fakSelect,
      fakKeys.map((f) => ({ value: f, label: f })),
      activeFak
    );
    const prodis = window.BPPP.FAKULTAS_PRODI[activeFak] || [];
    const activeProdi = prodis.includes(selectedProdi) ? selectedProdi : prodis[0] || "";
    populateSelect(
      prodiSelect,
      prodis.map((p) => ({ value: p, label: p })),
      activeProdi
    );
  }

  function updateClockWib() {
    const clockEl = el("liveClockWib");
    if (!clockEl) return;
    clockEl.textContent = `${new Date().toLocaleTimeString("id-ID", {
      hour: "2-digit",
      minute: "2-digit",
    })} WIB`;
  }

  function updateDbStatusUI() {
    const pill = el("btnOpenDbModal");
    const txt = el("dbStatusText");
    const box = el("dbModalStatusBox");
    if (Store.isOnline()) {
      pill.classList.remove("db-local");
      pill.classList.add("db-online");
      txt.textContent = "Supabase Online";
      const cfg = Store.getActiveConfig();
      box.className = "alert alert-success";
      box.innerHTML = `Terhubung ke <strong>Supabase Online</strong> (${U.escapeHtml(
        cfg ? cfg.source : "active"
      )}). Semua data akun, pengajuan, dan berkas tersimpan di database cloud.`;
    } else {
      pill.classList.remove("db-online");
      pill.classList.add("db-local");
      txt.textContent = "Mode Lokal (Demo)";
      box.className = "alert alert-info";
      box.innerHTML =
        "Saat ini aplikasi berjalan di <strong>Mode Lokal (localStorage)</strong>. Masukkan Project URL &amp; Anon Key Supabase untuk mengaktifkan mode online multi-user.";
    }
  }

  // ==========================================================================
  // DATA DERIVED / METRICS
  // ==========================================================================
  function splitCategories(list) {
    return {
      proposal: list.filter((s) =>
        String(s.jenisKarya || "").toLowerCase().includes("proposal")
      ),
      skripsi: list.filter(
        (s) =>
          !String(s.jenisKarya || "").toLowerCase().includes("proposal") &&
          s.jenjang === "S1"
      ),
      tesis: list.filter(
        (s) =>
          !String(s.jenisKarya || "").toLowerCase().includes("proposal") &&
          s.jenjang === "S2"
      ),
    };
  }

  function getFilteredReportLists() {
    const base =
      state.reportMode === "all"
        ? state.submissions
        : state.submissions.filter((s) => s.tanggal === state.reportDate);
    return splitCategories(base);
  }

  function getFilteredQueueList() {
    const cats = splitCategories(state.submissions);
    const base =
      state.adminTab === "proposal"
        ? cats.proposal
        : state.adminTab === "skripsi"
        ? cats.skripsi
        : cats.tesis;

    const q = state.queueSearch.trim().toLowerCase();
    return base.filter((item) => {
      if (
        state.filterPemeriksa !== "ALL" &&
        item.pustakawanPemeriksa !== state.filterPemeriksa
      ) {
        return false;
      }
      if (!q) return true;
      return (
        item.namaMahasiswa.toLowerCase().includes(q) ||
        item.nim.toLowerCase().includes(q) ||
        item.judul.toLowerCase().includes(q) ||
        item.id.toLowerCase().includes(q)
      );
    });
  }

  // ==========================================================================
  // RENDER VIEW SWITCHING
  // ==========================================================================
  function renderHeader() {
    const pendingCount = state.submissions.filter(
      (s) => s.status !== "Selesai"
    ).length;
    const badge = el("headerPendingBadge");
    badge.textContent = String(pendingCount);
    badge.classList.toggle("hidden", pendingCount === 0);

    const btnMhs = el("btnRoleMahasiswa");
    const btnStaff = el("btnRolePustakawan");
    btnMhs.classList.toggle("active", state.roleView === "mahasiswa");
    btnStaff.classList.toggle("active-staff", state.roleView === "pustakawan");
  }

  function syncStudentFormFromProfile() {
    const st = state.loggedInStudent;
    if (!st) return;
    if (!el("sfNama").value) el("sfNama").value = st.nama || "";
    if (!el("sfNim").value) el("sfNim").value = st.nim || "";
    if (!el("sfEmail").value) el("sfEmail").value = st.email || "";
    if (!el("sfNoHp").value) el("sfNoHp").value = st.noHp || "";
    state.selectedJenjang = st.jenjang || "S1";
    populateFakultasProdi(el("sfFakultas"), el("sfProdi"), st.fakultas, st.prodi);
    if (st.jenjang === "S2" && state.selectedKarya === "Skripsi") {
      selectKaryaCard("Tesis");
    }
  }

  function selectKaryaCard(jenis) {
    state.selectedKarya = jenis;
    document.querySelectorAll("#karyaSelector .karya-card").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.karya === jenis);
    });

    if (jenis === "Tesis") {
      state.selectedJenjang = "S2";
      populateFakultasProdi(
        el("sfFakultas"),
        el("sfProdi"),
        "Program Pascasarjana",
        "Magister Manajemen"
      );
    } else if (jenis === "Skripsi") {
      state.selectedJenjang = "S1";
      const curFak = el("sfFakultas").value;
      const nextFak =
        curFak === "Program Pascasarjana" ? "Fakultas Teknik" : curFak;
      populateFakultasProdi(el("sfFakultas"), el("sfProdi"), nextFak, el("sfProdi").value);
    }
  }

  function setStudentFormBanner(type, text) {
    const banner = el("studentFormBanner");
    if (!text) {
      banner.className = "alert hidden";
      banner.textContent = "";
      return;
    }
    banner.className = `alert alert-${type}`;
    banner.textContent = text;
  }

  function renderStudentDashboard() {
    const st = state.loggedInStudent;
    if (!st) return;

    el("studentAvatar").textContent = (st.nama || "US").slice(0, 2).toUpperCase();
    el("studentProfileName").textContent = st.nama;
    el("studentProfileNim").textContent = `NIM: ${st.nim}`;
    el("studentProfileMeta").textContent = `${st.fakultas} • ${st.prodi} (${st.jenjang} • ${st.kampus})`;

    const myList = state.submissions.filter((s) => s.nim === st.nim);
    const pendingSurveys = myList.filter(
      (s) => s.status === "Selesai" && !s.survey
    ).length;

    el("mySubmissionsCount").textContent = String(myList.length);
    el("studentSurveyAlert").classList.toggle("hidden", pendingSurveys === 0);
    el("pendingSurveyCountText").textContent = `${pendingSurveys} hasil pengecekan selesai`;

    el("btnSubTabAjukan").classList.toggle("active", state.studentSubTab === "ajukan");
    el("btnSubTabProgres").classList.toggle("active", state.studentSubTab === "progres");
    el("studentSubmitForm").classList.toggle("hidden", state.studentSubTab !== "ajukan");
    el("studentProgressContainer").classList.toggle(
      "hidden",
      state.studentSubTab !== "progres"
    );

    if (state.studentSubTab === "progres") {
      renderStudentProgress(myList);
    }
  }

  function renderStudentProgress(myList) {
    const container = el("studentProgressContainer");
    if (myList.length === 0) {
      container.innerHTML = `<div class="card" style="padding:32px;text-align:center;font-size:12.5px;color:#64748b;">
        Belum ada riwayat pengajuan pada akun NIM <strong>${U.escapeHtml(
          state.loggedInStudent.nim
        )}</strong>. Silakan ajukan naskah melalui tab <strong>Ajukan Cek Plagiarisme</strong>.
      </div>`;
      return;
    }

    container.innerHTML = myList
      .map((item) => {
        const draft = state.surveyDrafts[item.id] || { rating: 5, comment: "" };
        const isProposal = String(item.jenisKarya || "")
          .toLowerCase()
          .includes("proposal");
        const statusClass =
          item.status !== "Selesai"
            ? "badge-amber"
            : item.hasilLulus
            ? "badge-green"
            : "badge-rose";
        const statusLabel =
          item.status !== "Selesai"
            ? item.status
            : item.hasilLulus
            ? "Selesai • Lulus"
            : "Selesai • Belum Lulus";

        const step2Done =
          item.status === "Sedang Diperiksa" || item.status === "Selesai";
        const step3Done = item.status === "Selesai";

        let resultBlock = "";
        if (item.status === "Selesai") {
          const reviseBlock =
            item.hasilLulus === false
              ? `<div class="alert alert-error" style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;">
                  <span>Hasil melebihi batas ketentuan. Silakan revisi naskah Anda dan unggah ulang.</span>
                  <button type="button" class="btn btn-danger btn-sm" data-action="resubmit" data-id="${U.escapeHtml(
                    item.id
                  )}">↻ Kirim Ulang Revisi</button>
                </div>`
              : "";

          const surveyOrDownloadBlock = !item.survey
            ? `<div class="survey-box">
                <div class="font-bold text-xs" style="color:#78350f;">
                  Wajib Isi Survei Kepuasan Layanan BPPP USNI untuk Mengunduh Hasil
                </div>
                <div class="rating-row">
                  ${[1, 2, 3, 4, 5]
                    .map(
                      (n) =>
                        `<button type="button" class="rating-btn ${
                          Number(draft.rating) === n ? "active" : ""
                        }" data-action="rate" data-id="${U.escapeHtml(
                          item.id
                        )}" data-rating="${n}">${n} ★</button>`
                    )
                    .join("")}
                </div>
                <input type="text" class="input-compact" data-action="survey-comment" data-id="${U.escapeHtml(
                  item.id
                )}" value="${U.escapeHtml(
                draft.comment
              )}" placeholder="Tulis penilaian / saran pelayanan perpustakaan..." />
                <div>
                  <button type="button" class="btn btn-navy btn-sm" data-action="save-survey" data-id="${U.escapeHtml(
                    item.id
                  )}">Kirim Survei &amp; Buka Unduhan Hasil →</button>
                </div>
              </div>`
            : `<div class="form-stack">
                <div class="alert alert-success">
                  ✓ Survei Kepuasan Terkirim (${item.survey.rating}/5 Bintang)${
                    item.survey.comment
                      ? ` — "${U.escapeHtml(item.survey.comment)}"`
                      : ""
                  }
                </div>
                <div class="btn-group">
                  <button type="button" class="btn btn-dark btn-sm" data-action="dl-pdf" data-id="${U.escapeHtml(
                    item.id
                  )}">⬇ Unduh PDF Hasil Turnitin</button>
                  ${
                    !isProposal && item.hasilLulus
                      ? `<button type="button" class="btn btn-blue btn-sm" data-action="dl-surat" data-id="${U.escapeHtml(
                          item.id
                        )}">🏅 Unduh Surat Bebas Plagiarisme (.doc)</button>`
                      : ""
                  }
                </div>
              </div>`;

          resultBlock = `<div class="result-panel">
            <div class="text-xs">
              <strong>Similarity Index:</strong> ${item.similarity}% •
              <strong>Indikasi AI:</strong> ${item.aiScore}% •
              <strong>Pemeriksa:</strong> ${U.escapeHtml(item.pustakawanPemeriksa)}
            </div>
            <div class="muted-text" style="margin:0;">${U.escapeHtml(item.catatanAdmin)}</div>
            ${reviseBlock}
            ${surveyOrDownloadBlock}
          </div>`;
        }

        return `<article class="progress-card">
          <div class="progress-top">
            <div class="progress-tags">
              <span class="ticket-id">${U.escapeHtml(item.id)}</span>
              <span class="badge badge-slate">${U.escapeHtml(item.jenisKarya)} • ${U.escapeHtml(
          item.jenjang
        )}</span>
              ${
                item.kabiroAcc
                  ? '<span class="badge badge-green">✓ Disahkan Kabiro BPPP</span>'
                  : ""
              }
            </div>
            <span class="badge ${statusClass}">${U.escapeHtml(statusLabel)}</span>
          </div>
          <div class="font-bold text-xs">${U.escapeHtml(item.judul)}</div>
          <div class="stepper">
            <div class="step-pill done">1. Terkirim</div>
            <div class="step-pill ${step2Done ? "done" : ""}">2. Sedang Diperiksa</div>
            <div class="step-pill ${step3Done ? "done" : ""}">3. Selesai</div>
          </div>
          ${resultBlock}
        </article>`;
      })
      .join("");
  }

  // ==========================================================================
  // RENDER STAFF / KABIRO DASHBOARD
  // ==========================================================================
  function renderStaffDashboard() {
    if (!state.staffRole) return;
    const isKabiro = state.staffRole === "kabiro";

    el("staffHeroTitle").textContent = isKabiro
      ? "Dashboard Kepala Biro BPPP 📚"
      : "Dashboard Pustakawan 📚";
    const roleBadge = el("staffRoleBadge");
    roleBadge.textContent = isKabiro
      ? "Febri Nurul Huda, S.IP, MM • Pengesahan ACC Aktif"
      : "Staf Layanan Teknis & Verifikasi Turnitin";
    roleBadge.classList.toggle("is-kabiro", isKabiro);

    el("activePustakawanSelect").classList.toggle("hidden", isKabiro);
    el("activePustakawanSelect").value = state.activePustakawanActor;

    const catsAll = splitCategories(state.submissions);
    const completed = state.submissions.filter((s) => s.status === "Selesai");
    const pendingCount = state.submissions.length - completed.length;
    const durations = completed
      .map((s) =>
        U.calculateWorkingDurationMinutes(
          s.startedAt || s.submittedAt,
          s.completedAt
        )
      )
      .filter((d) => d !== null);
    const avgDur =
      durations.length > 0
        ? Math.round(durations.reduce((a, b) => a + b, 0) / durations.length)
        : 0;
    const metSla = durations.filter((d) => d <= 1440).length;
    const slaPct =
      durations.length > 0
        ? ((metSla / durations.length) * 100).toFixed(1)
        : "100.0";
    const surveys = state.submissions.map((s) => s.survey).filter(Boolean);
    const avgRating =
      surveys.length > 0
        ? (
            surveys.reduce((a, b) => a + b.rating, 0) / surveys.length
          ).toFixed(1)
        : "5.0";

    el("kpiTotal").textContent = String(state.submissions.length);
    el("kpiTotalSub").textContent = `${catsAll.proposal.length} Prop • ${catsAll.skripsi.length} S1 • ${catsAll.tesis.length} S2`;
    el("kpiPending").textContent = String(pendingCount);
    el("kpiSla").textContent = `${slaPct}%`;
    el("kpiAvgDur").textContent =
      durations.length > 0 ? U.formatDurationLabel(avgDur) : "-";
    el("kpiRating").textContent = avgRating;
    el("kpiRatingSub").textContent = `${surveys.length} responden`;

    el("countTabProposal").textContent = String(catsAll.proposal.length);
    el("countTabSkripsi").textContent = String(catsAll.skripsi.length);
    el("countTabTesis").textContent = String(catsAll.tesis.length);

    document.querySelectorAll("#adminTabBar .subtab-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.admintab === state.adminTab);
    });

    const isLaporan = state.adminTab === "laporan";
    el("adminQueuePanel").classList.toggle("hidden", isLaporan);
    el("adminReportPanel").classList.toggle("hidden", !isLaporan);

    if (isLaporan) {
      renderReportPanel();
    } else {
      renderQueueTable();
    }
  }

  function renderQueueTable() {
    const titles = {
      proposal:
        "Daftar Pengajuan Proposal Skripsi / Tesis (Otomatis Lulus Berapapun Persentasenya)",
      skripsi:
        "Daftar Pengajuan Skripsi Program Sarjana S1 (Batas Maksimal 30% - SK Rektor 044/2026)",
      tesis:
        "Daftar Pengajuan Tesis Program Magister S2 (Batas Maksimal 20% - SK Rektor 044/2026)",
    };
    el("queueHeaderTitle").textContent = titles[state.adminTab] || "";

    const list = getFilteredQueueList();
    const tbody = el("adminQueueTbody");

    if (list.length === 0) {
      tbody.innerHTML =
        '<tr><td colspan="8" style="text-align:center;padding:30px;color:#64748b;">Tidak ada naskah yang sesuai pada kategori ini.</td></tr>';
      return;
    }

    const isKabiro = state.staffRole === "kabiro";

    tbody.innerHTML = list
      .map((item) => {
        const durMin = U.calculateWorkingDurationMinutes(
          item.startedAt || item.submittedAt,
          item.completedAt
        );
        const slaObj = U.evaluateSlaStatus(durMin);
        const isProposal = String(item.jenisKarya || "")
          .toLowerCase()
          .includes("proposal");

        const pemeriksaOpts = window.BPPP.PUSTAKAWAN_PEMERIKSA.map(
          (nama) =>
            `<option value="${U.escapeHtml(nama)}"${
              nama === (item.pustakawanPemeriksa || window.BPPP.PUSTAKAWAN_PEMERIKSA[4])
                ? " selected"
                : ""
            }>${U.escapeHtml(nama)}</option>`
        ).join("");

        const hasilHtml =
          item.status !== "Selesai"
            ? `<span class="badge ${
                item.status === "Sedang Diperiksa" ? "badge-blue" : "badge-amber"
              }">${U.escapeHtml(item.status)}</span>`
            : `<div style="display:flex;flex-direction:column;gap:4px;">
                <span class="badge ${
                  item.hasilLulus ? "badge-green" : "badge-rose"
                }" style="width:fit-content;">${
                item.hasilLulus ? "Lulus" : "Belum Lulus"
              }</span>
                <div class="font-bold" style="font-size:11px;">Sim: ${
                  item.similarity
                }% • AI: ${item.aiScore}%</div>
                ${
                  item.turnitinPdfName
                    ? `<button type="button" class="link-btn link-blue" data-action="dl-pdf" data-id="${U.escapeHtml(
                        item.id
                      )}" title="${U.escapeHtml(item.turnitinPdfName)}">PDF: ${U.escapeHtml(
                        item.turnitinPdfName
                      )}</button>`
                    : ""
                }
              </div>`;

        const slaColor =
          slaObj.met === null
            ? "#64748b"
            : slaObj.met
            ? "#059669"
            : "#e11d48";

        let kabiroHtml = "";
        if (item.status !== "Selesai") {
          kabiroHtml = '<span class="badge badge-slate">Menunggu Hasil Periksa</span>';
        } else if (item.kabiroAcc) {
          kabiroHtml = `<span class="badge badge-green">✓ Sudah ACC (${U.formatTimeHM(
            item.kabiroAccAt
          )})</span>${
            isKabiro
              ? `<button type="button" class="link-btn link-rose" data-action="toggle-acc" data-id="${U.escapeHtml(
                  item.id
                )}">Batalkan ACC</button>`
              : ""
          }`;
        } else if (isKabiro) {
          kabiroHtml = `<button type="button" class="btn btn-amber btn-sm btn-full" data-action="toggle-acc" data-id="${U.escapeHtml(
            item.id
          )}">✓ ACC Hasil Kerja</button>`;
        } else {
          kabiroHtml = '<span class="badge badge-amber">Menunggu ACC Kabiro</span>';
        }

        return `<tr>
          <td style="white-space:nowrap;">
            <div class="ticket-id" style="font-size:12.5px;">${U.escapeHtml(item.id)}</div>
            <div class="muted-xs">Masuk: ${U.formatTimeHM(item.submittedAt)}</div>
          </td>
          <td>
            <div class="font-bold">${U.escapeHtml(item.namaMahasiswa)}</div>
            <div class="muted-xs">NIM: ${U.escapeHtml(item.nim)}</div>
            <div class="muted-xs">${U.escapeHtml(item.prodi)} • ${U.escapeHtml(
          item.kampus
        )}</div>
          </td>
          <td style="max-width:260px;">
            <div class="font-bold" style="color:#1e293b;">${U.escapeHtml(item.judul)}</div>
            <div style="margin-top:6px;display:flex;flex-direction:column;gap:3px;">
              <button type="button" class="link-btn link-blue" data-action="dl-word" data-id="${U.escapeHtml(
                item.id
              )}">⬇ Unduh Word (${U.escapeHtml(item.wordFileName)})</button>
              ${
                item.accFileName
                  ? `<button type="button" class="link-btn link-green" data-action="dl-acc" data-id="${U.escapeHtml(
                      item.id
                    )}">⬇ Unduh Bukti ACC (${U.escapeHtml(item.accFileName)})</button>`
                  : '<span class="muted-xs" style="font-style:italic;">Tanpa lampiran bukti ACC</span>'
              }
            </div>
          </td>
          <td>
            <div class="micro-label">Pemeriksa</div>
            <select class="cell-select" data-action="assign-pemeriksa" data-id="${U.escapeHtml(
              item.id
            )}">${pemeriksaOpts}</select>
          </td>
          <td>${hasilHtml}</td>
          <td style="white-space:nowrap;">
            <div class="font-bold">${U.formatDurationLabel(durMin)}</div>
            <div style="font-size:11px;font-weight:700;color:${slaColor};">${U.escapeHtml(
          slaObj.label
        )}</div>
          </td>
          <td class="text-right" style="white-space:nowrap;">
            <div class="action-col">
              ${
                item.status === "Terkirim"
                  ? `<button type="button" class="btn btn-amber btn-sm" data-action="start-process" data-id="${U.escapeHtml(
                      item.id
                    )}">Mulai Periksa</button>`
                  : ""
              }
              <button type="button" class="btn btn-navy btn-sm" data-action="open-verify" data-id="${U.escapeHtml(
                item.id
              )}">${item.status === "Selesai" ? "Edit Hasil" : "Input Hasil Turnitin"}</button>
              ${
                item.status === "Selesai" && !isProposal && item.hasilLulus
                  ? `<button type="button" class="btn btn-blue btn-sm" data-action="dl-surat" data-id="${U.escapeHtml(
                      item.id
                    )}">🏅 Surat Bebas Plagiasi</button>`
                  : ""
              }
              ${
                item.status === "Selesai"
                  ? `<button type="button" class="btn btn-emerald btn-sm" data-action="open-email" data-id="${U.escapeHtml(
                      item.id
                    )}">✉ Kirim Email</button>`
                  : ""
              }
            </div>
          </td>
          <td>
            <div class="kabiro-box">
              <div class="font-bold" style="font-size:11px;">Febri Nurul Huda, S.IP, MM</div>
              <div class="muted-xs">Kepala Biro BPPP USNI</div>
              ${kabiroHtml}
            </div>
          </td>
        </tr>`;
      })
      .join("");
  }

  function renderReportPanel() {
    el("btnReportDaily").classList.toggle("active", state.reportMode === "daily");
    el("btnReportAll").classList.toggle("active", state.reportMode === "all");
    el("reportDateWrap").classList.toggle("hidden", state.reportMode !== "daily");
    el("reportDateInput").value = state.reportDate;

    const lists = getFilteredReportLists();
    const mP = U.computeCategoryMetrics(lists.proposal, true);
    const mS = U.computeCategoryMetrics(lists.skripsi, false);
    const mT = U.computeCategoryMetrics(lists.tesis, false);

    const cardHtml = (title, badgeText, headClass, accentColor, m, passLabel, revLabel) => `
      <div class="rekap-card">
        <div class="rekap-head ${headClass}">
          <span>${title}</span>
          <span class="rekap-pill">${badgeText}</span>
        </div>
        <div class="rekap-body">
          <div class="rekap-row"><span>Total naskah masuk</span><strong>${m.total} naskah</strong></div>
          <div class="rekap-row"><span>${passLabel}</span><strong style="color:#059669;">${m.passed} naskah</strong></div>
          <div class="rekap-row"><span>${revLabel}</span><strong style="color:${m.revise > 0 ? "#e11d48" : "#0f172a"};">${m.revise} naskah</strong></div>
          <div class="rekap-row"><span>Rata-rata similaritas</span><strong>${m.avgSim}%</strong></div>
          <div class="rekap-row"><span>Memenuhi SLA (≤ 1 Hari Kerja)</span><strong>${m.metSlaCount} / ${m.measuredSla} layanan</strong></div>
          <div class="rekap-row"><strong>Capaian SLA</strong><strong style="color:${accentColor};">${m.slaPercent}%</strong></div>
        </div>
      </div>`;

    el("reportMetricsGrid").innerHTML =
      cardHtml(
        "REKAPITULASI — PROPOSAL SKRIPSI",
        "Otomatis Lulus",
        "rekap-head-navy",
        "#0F3D7A",
        mP,
        "Naskah lolos uji (acuan)",
        "Naskah perlu revisi"
      ) +
      cardHtml(
        "REKAPITULASI — SKRIPSI (S1)",
        "Maks ≤ 30%",
        "rekap-head-emerald",
        "#047857",
        mS,
        "Naskah lolos uji (≤ 30%)",
        "Naskah perlu revisi (> 30%)"
      ) +
      cardHtml(
        "REKAPITULASI — TESIS MAGISTER (S2)",
        "Maks ≤ 20%",
        "rekap-head-purple",
        "#7E22CE",
        mT,
        "Naskah lolos uji (≤ 20%)",
        "Naskah perlu revisi (> 20%)"
      );
  }

  function renderAll() {
    renderHeader();

    const showStudentAuth =
      state.roleView === "mahasiswa" && !state.loggedInStudent;
    const showStudentDash =
      state.roleView === "mahasiswa" && Boolean(state.loggedInStudent);
    const showStaffAuth = state.roleView === "pustakawan" && !state.staffRole;
    const showStaffDash =
      state.roleView === "pustakawan" && Boolean(state.staffRole);

    el("viewStudentAuth").classList.toggle("hidden", !showStudentAuth);
    el("viewStudentDashboard").classList.toggle("hidden", !showStudentDash);
    el("viewStaffAuth").classList.toggle("hidden", !showStaffAuth);
    el("viewStaffDashboard").classList.toggle("hidden", !showStaffDash);

    if (showStudentAuth) {
      el("btnAuthTabLogin").classList.toggle("active", state.authTab === "login");
      el("btnAuthTabRegister").classList.toggle(
        "active",
        state.authTab === "register"
      );
      el("studentLoginForm").classList.toggle("hidden", state.authTab !== "login");
      el("studentRegisterForm").classList.toggle(
        "hidden",
        state.authTab !== "register"
      );
    }

    if (showStudentDash) {
      renderStudentDashboard();
    }

    if (showStaffDash) {
      renderStaffDashboard();
    }
  }

  // ==========================================================================
  // MODALS: VERIFY TURNITIN, EMAIL RESMI, & SUPABASE CONFIG
  // ==========================================================================
  function openVerifyModal(id) {
    const item = state.submissions.find((s) => s.id === id);
    if (!item) return;
    state.verifyItemId = id;
    state.verifyPdfFile = null;

    el("verifyModalMeta").textContent = `${item.id} • ${item.namaMahasiswa} (${item.nim})`;
    el("verifyModalJudul").textContent = item.judul;
    el("verifyModalCategory").textContent = `Jenjang: ${item.jenjang} • Kategori: ${item.jenisKarya}`;
    el("verifyPemeriksa").value =
      item.pustakawanPemeriksa || state.activePustakawanActor;
    el("verifySim").value = item.similarity !== null ? String(item.similarity) : "";
    el("verifyAi").value = item.aiScore !== null ? String(item.aiScore) : "";
    el("verifyCatatan").value = item.catatanAdmin || "";
    el("verifyPdfInput").value = "";

    const pdfStatus = el("verifyPdfStatus");
    if (item.turnitinPdfName) {
      pdfStatus.textContent = `File PDF siap dilampirkan: ${item.turnitinPdfName}`;
      pdfStatus.classList.remove("hidden");
    } else {
      pdfStatus.classList.add("hidden");
    }

    updateVerifyAutoPreview();
    el("verifyModal").classList.remove("hidden");
  }

  function updateVerifyAutoPreview() {
    const item = state.submissions.find((s) => s.id === state.verifyItemId);
    const preview = el("verifyAutoPreview");
    const simStr = el("verifySim").value;
    const aiStr = el("verifyAi").value;
    if (!item || simStr === "" || aiStr === "") {
      preview.classList.add("hidden");
      return;
    }
    const res = U.evaluateEligibility(item.jenisKarya, item.jenjang, simStr, aiStr);
    preview.className = `alert ${res.passed ? "alert-success" : "alert-error"}`;
    preview.innerHTML = `<div class="font-bold">STATUS OTOMATIS: ${
      res.passed ? "LULUS PENGECEKAN" : "BELUM LULUS (PERLU PERBAIKAN)"
    }</div><div style="margin-top:3px;font-size:11.5px;">${U.escapeHtml(
      res.reason
    )}</div>`;
  }

  function openEmailModal(id) {
    const item = state.submissions.find((s) => s.id === id);
    if (!item) return;
    state.emailItemId = id;
    const draft = U.buildEmailDraft(item);

    el("emailModalMeta").textContent = `Akun Resmi: perpustakaan@usni.ac.id → Tujuan: ${item.email}`;
    el("emailPdfFileName").textContent =
      item.turnitinPdfName || `Hasil_Turnitin_${item.nim}.pdf`;
    el("emailSubjectBox").textContent = draft.subject;
    el("emailBodyLabel").textContent = `Isi Pesan Resmi (${
      item.hasilLulus ? "Format SUDAH LOLOS" : "Format BELUM LOLOS"
    }):`;
    el("emailBodyText").value = draft.body;
    el("emailCopiedToast").classList.add("hidden");
    el("emailModal").classList.remove("hidden");
  }

  // ==========================================================================
  // EVENT BINDINGS
  // ==========================================================================
  function bindEvents() {
    // Role Switcher
    el("btnRoleMahasiswa").addEventListener("click", () => {
      state.roleView = "mahasiswa";
      renderAll();
    });
    el("btnRolePustakawan").addEventListener("click", () => {
      state.roleView = "pustakawan";
      renderAll();
    });

    // Student Auth Tabs
    el("btnAuthTabLogin").addEventListener("click", () => {
      state.authTab = "login";
      el("studentAuthError").classList.add("hidden");
      renderAll();
    });
    el("btnAuthTabRegister").addEventListener("click", () => {
      state.authTab = "register";
      el("studentAuthError").classList.add("hidden");
      renderAll();
    });

    // Register Cascading Dropdowns
    el("regJenjang").addEventListener("change", (e) => {
      const fak =
        e.target.value === "S2" ? "Program Pascasarjana" : "Fakultas Teknik";
      populateFakultasProdi(el("regFakultas"), el("regProdi"), fak, "");
    });
    el("regFakultas").addEventListener("change", (e) => {
      populateFakultasProdi(el("regFakultas"), el("regProdi"), e.target.value, "");
    });

    // Student Login Submit
    el("studentLoginForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const nim = el("loginNim").value.trim();
      const pass = el("loginPassword").value;
      const found = state.accounts.find(
        (acc) => acc.nim === nim && acc.password === pass
      );
      if (!found) {
        const errEl = el("studentAuthError");
        errEl.textContent =
          "NIM atau password tidak sesuai. Silakan periksa kembali atau daftar akun baru.";
        errEl.classList.remove("hidden");
        return;
      }
      el("studentAuthError").classList.add("hidden");
      el("loginPassword").value = "";
      state.loggedInStudent = found;
      Store.saveStudentSession(found);
      syncStudentFormFromProfile();
      renderAll();
    });

    // Student Register Submit
    el("studentRegisterForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      const errEl = el("studentAuthError");
      const newAcc = {
        nama: el("regNama").value.trim(),
        nim: el("regNim").value.trim(),
        email: el("regEmail").value.trim(),
        noHp: el("regNoHp").value.trim(),
        jenjang: el("regJenjang").value,
        kampus: el("regKampus").value,
        fakultas: el("regFakultas").value,
        prodi: el("regProdi").value,
        password: el("regPassword").value.trim(),
      };
      if (!newAcc.nama || !newAcc.nim || !newAcc.email || !newAcc.password) {
        errEl.textContent =
          "Mohon lengkapi Nama, NIM, Email, dan Password pendaftaran akun.";
        errEl.classList.remove("hidden");
        return;
      }
      if (state.accounts.some((acc) => acc.nim === newAcc.nim)) {
        errEl.textContent =
          "NIM tersebut sudah terdaftar. Silakan masuk melalui tab Login.";
        errEl.classList.remove("hidden");
        return;
      }
      try {
        state.accounts = await Store.registerStudentAccount(
          newAcc,
          state.accounts
        );
        errEl.classList.add("hidden");
        state.loggedInStudent = newAcc;
        Store.saveStudentSession(newAcc);
        syncStudentFormFromProfile();
        showToast("Akun berhasil didaftarkan!");
        renderAll();
      } catch (err) {
        errEl.textContent = `Gagal mendaftar akun: ${err.message}`;
        errEl.classList.remove("hidden");
      }
    });

    // Student Logout & Sub-tabs
    el("btnStudentLogout").addEventListener("click", () => {
      state.loggedInStudent = null;
      Store.saveStudentSession(null);
      el("sfNama").value = "";
      el("sfNim").value = "";
      el("sfEmail").value = "";
      el("sfNoHp").value = "";
      renderAll();
    });

    el("btnSubTabAjukan").addEventListener("click", () => {
      state.studentSubTab = "ajukan";
      renderAll();
    });
    el("btnSubTabProgres").addEventListener("click", () => {
      state.studentSubTab = "progres";
      renderAll();
    });
    el("btnGoSurveyTab").addEventListener("click", () => {
      state.studentSubTab = "progres";
      renderAll();
    });

    // Student Submission Form Controls
    el("karyaSelector").addEventListener("click", (e) => {
      const btn = e.target.closest(".karya-card");
      if (btn) selectKaryaCard(btn.dataset.karya);
    });
    el("sfFakultas").addEventListener("change", (e) => {
      populateFakultasProdi(el("sfFakultas"), el("sfProdi"), e.target.value, "");
    });

    el("sfWordFile").addEventListener("change", (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const lower = file.name.toLowerCase();
      if (!lower.endsWith(".doc") && !lower.endsWith(".docx")) {
        setStudentFormBanner(
          "error",
          "Format file ditolak! Sistem hanya menerima naskah Microsoft Word (.doc atau .docx)."
        );
        e.target.value = "";
        state.pendingWordFile = null;
        el("sfWordFileBadge").classList.add("hidden");
        return;
      }
      state.pendingWordFile = file;
      el("sfWordFileBadge").textContent = `✓ ${file.name}`;
      el("sfWordFileBadge").classList.remove("hidden");
      setStudentFormBanner(null, "");
    });

    el("sfAccFile").addEventListener("change", (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      state.pendingAccFile = file;
      state.prefillAccFileName = file.name;
      state.prefillAccFileUrl = null;
      el("sfAccFileBadge").textContent = `✓ ${file.name}`;
      el("sfAccFileBadge").classList.remove("hidden");
    });

    el("studentSubmitForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      const nama = el("sfNama").value.trim();
      const nim = el("sfNim").value.trim();
      const email = el("sfEmail").value.trim();
      const noHp = el("sfNoHp").value.trim();
      const judul = el("sfJudul").value.trim();
      const dosen1 = el("sfDosen1").value.trim();
      const dosen2 = el("sfDosen2").value.trim();

      if (!nama || !nim || !email || !noHp || !judul || !dosen1) {
        setStudentFormBanner(
          "error",
          "Mohon lengkapi seluruh kolom wajib bertanda (*) sebelum mengirim pengajuan."
        );
        return;
      }
      if (!state.pendingWordFile) {
        setStudentFormBanner(
          "error",
          "Wajib mengunggah file naskah karya ilmiah dalam format Word (.doc atau .docx)."
        );
        return;
      }

      const btn = el("btnSubmitSubmission");
      btn.disabled = true;
      btn.textContent = "Mengunggah & Mengirim Pengajuan...";

      try {
        const ticketId = `USNI-${new Date().getFullYear()}-${Math.floor(
          1000 + Math.random() * 9000
        )}`;
        const wordRes = await Store.uploadFile(
          "word",
          ticketId,
          state.pendingWordFile
        );
        let accName = state.prefillAccFileName || "";
        let accUrl = state.prefillAccFileUrl || null;
        if (state.pendingAccFile) {
          const accRes = await Store.uploadFile(
            "acc",
            ticketId,
            state.pendingAccFile
          );
          accName = accRes.name;
          accUrl = accRes.url;
        }

        const newSubmission = {
          id: ticketId,
          tanggal: U.todayStr(),
          submittedAt: new Date().toISOString(),
          startedAt: null,
          completedAt: null,
          namaMahasiswa: nama,
          nim,
          email,
          noHp,
          jenjang: state.selectedJenjang,
          kampus:
            (state.loggedInStudent && state.loggedInStudent.kampus) || "Kampus A",
          fakultas: el("sfFakultas").value,
          prodi: el("sfProdi").value,
          jenisKarya: state.selectedKarya,
          judul,
          dosen1,
          dosen2,
          wordFileName: wordRes.name,
          wordFileUrl: wordRes.url,
          accFileName: accName,
          accFileUrl: accUrl,
          turnitinPdfName: "",
          turnitinPdfUrl: null,
          pustakawanPemeriksa: window.BPPP.PUSTAKAWAN_PEMERIKSA[4],
          kabiroAcc: false,
          kabiroAccAt: null,
          status: "Terkirim",
          hasilLulus: null,
          similarity: null,
          aiScore: null,
          catatanAdmin: "",
          emailSentAt: null,
          survey: null,
        };

        state.submissions = await Store.insertSubmission(
          newSubmission,
          state.submissions
        );

        el("sfJudul").value = "";
        el("sfWordFile").value = "";
        el("sfAccFile").value = "";
        el("sfWordFileBadge").classList.add("hidden");
        el("sfAccFileBadge").classList.add("hidden");
        state.pendingWordFile = null;
        state.pendingAccFile = null;
        state.prefillAccFileName = "";
        state.prefillAccFileUrl = null;

        setStudentFormBanner(
          "success",
          `Pengajuan berhasil terkirim dengan Kode Tiket ${ticketId}. Target penyelesaian SLA maksimal 1 hari kerja.`
        );
        state.studentSubTab = "progres";
        showToast(`Tiket ${ticketId} berhasil dikirim!`);
        renderAll();
      } catch (err) {
        setStudentFormBanner("error", `Gagal mengirim pengajuan: ${err.message}`);
      } finally {
        btn.disabled = false;
        btn.textContent = "Kirim Pengajuan Pengecekan Plagiarisme Sekarang";
      }
    });

    // Student Progress Delegated Actions (Resubmit, Survey, Downloads)
    el("studentProgressContainer").addEventListener("click", async (e) => {
      const btn = e.target.closest("[data-action]");
      if (!btn) return;
      const action = btn.dataset.action;
      const id = btn.dataset.id;
      const item = state.submissions.find((s) => s.id === id);
      if (!item) return;

      if (action === "rate") {
        const prev = state.surveyDrafts[id] || { rating: 5, comment: "" };
        state.surveyDrafts[id] = { ...prev, rating: Number(btn.dataset.rating) };
        renderStudentDashboard();
      } else if (action === "save-survey") {
        const draft = state.surveyDrafts[id] || { rating: 5, comment: "" };
        const updated = {
          ...item,
          survey: {
            rating: Number(draft.rating || 5),
            comment: (draft.comment || "").trim(),
            submittedAt: new Date().toISOString(),
          },
        };
        try {
          state.submissions = await Store.updateSubmission(
            updated,
            state.submissions
          );
          showToast("Terima kasih! Survei terkirim & unduhan dibuka.");
          renderAll();
        } catch (err) {
          showToast(`Gagal menyimpan survei: ${err.message}`);
        }
      } else if (action === "dl-pdf") {
        Exp.downloadTurnitinPdf(item);
      } else if (action === "dl-surat") {
        Exp.downloadSuratBebasPlagiasi(item);
      } else if (action === "resubmit") {
        el("sfNama").value = item.namaMahasiswa;
        el("sfNim").value = item.nim;
        el("sfEmail").value = item.email;
        el("sfNoHp").value = item.noHp;
        el("sfJudul").value = item.judul;
        el("sfDosen1").value = item.dosen1;
        el("sfDosen2").value = item.dosen2 || "";
        selectKaryaCard(item.jenisKarya);
        state.selectedJenjang = item.jenjang;
        populateFakultasProdi(
          el("sfFakultas"),
          el("sfProdi"),
          item.fakultas,
          item.prodi
        );
        state.pendingWordFile = null;
        el("sfWordFileBadge").classList.add("hidden");
        state.prefillAccFileName = item.accFileName || "";
        state.prefillAccFileUrl = item.accFileUrl || null;
        if (item.accFileName) {
          el("sfAccFileBadge").textContent = `✓ ${item.accFileName}`;
          el("sfAccFileBadge").classList.remove("hidden");
        }
        setStudentFormBanner(
          "warn",
          `Mode Perbaikan Naskah (${item.id}): Silakan unggah kembali file Word (.doc / .docx) yang telah direvisi.`
        );
        state.studentSubTab = "ajukan";
        renderAll();
      }
    });

    el("studentProgressContainer").addEventListener("input", (e) => {
      if (e.target.dataset.action === "survey-comment") {
        const id = e.target.dataset.id;
        const prev = state.surveyDrafts[id] || { rating: 5, comment: "" };
        state.surveyDrafts[id] = { ...prev, comment: e.target.value };
      }
    });

    // Staff Login & Logout
    el("staffLoginForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      const errEl = el("staffAuthError");
      const res = await Store.verifyStaffLogin(
        el("staffUsername").value,
        el("staffPassword").value
      );
      if (!res) {
        errEl.textContent =
          "Username atau password salah. Gunakan admin / admin (Staf Pustakawan) atau kabiro / kabiro (Kepala Biro BPPP).";
        errEl.classList.remove("hidden");
        return;
      }
      errEl.classList.add("hidden");
      el("staffPassword").value = "";
      state.staffRole = res.role;
      if (res.role === "kabiro") {
        state.activePustakawanActor = window.BPPP.PUSTAKAWAN_PEMERIKSA[0];
      }
      Store.saveStaffSession(res.role);
      renderAll();
    });

    el("btnStaffLogout").addEventListener("click", () => {
      state.staffRole = null;
      Store.saveStaffSession(null);
      el("staffUsername").value = "";
      el("staffPassword").value = "";
      renderAll();
    });

    el("activePustakawanSelect").addEventListener("change", (e) => {
      state.activePustakawanActor = e.target.value;
    });

    el("btnRefreshData").addEventListener("click", async () => {
      const data = await Store.fetchAllData();
      state.accounts = data.accounts;
      state.submissions = data.submissions;
      showToast("Data berhasil dimuat ulang.");
      renderAll();
    });

    // Admin Tabs & Filters
    el("adminTabBar").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-admintab]");
      if (!btn) return;
      state.adminTab = btn.dataset.admintab;
      renderStaffDashboard();
    });

    el("filterPemeriksa").addEventListener("change", (e) => {
      state.filterPemeriksa = e.target.value;
      renderQueueTable();
    });

    el("queueSearch").addEventListener("input", (e) => {
      state.queueSearch = e.target.value;
      renderQueueTable();
    });

    // Queue Table Delegated Events
    el("adminQueueTbody").addEventListener("change", async (e) => {
      if (e.target.dataset.action !== "assign-pemeriksa") return;
      const item = state.submissions.find((s) => s.id === e.target.dataset.id);
      if (!item) return;
      const updated = { ...item, pustakawanPemeriksa: e.target.value };
      state.submissions = await Store.updateSubmission(updated, state.submissions);
      showToast(`Pemeriksa diubah ke ${e.target.value}`);
    });

    el("adminQueueTbody").addEventListener("click", async (e) => {
      const btn = e.target.closest("[data-action]");
      if (!btn) return;
      const action = btn.dataset.action;
      const id = btn.dataset.id;
      const item = state.submissions.find((s) => s.id === id);
      if (!item) return;

      if (action === "dl-word") {
        Exp.downloadWordFile(item);
      } else if (action === "dl-acc") {
        Exp.downloadAccFile(item);
      } else if (action === "dl-pdf") {
        Exp.downloadTurnitinPdf(item);
      } else if (action === "dl-surat") {
        Exp.downloadSuratBebasPlagiasi(item);
      } else if (action === "open-verify") {
        openVerifyModal(id);
      } else if (action === "open-email") {
        openEmailModal(id);
      } else if (action === "start-process") {
        const updated = {
          ...item,
          status: "Sedang Diperiksa",
          startedAt: item.startedAt || new Date().toISOString(),
          pustakawanPemeriksa:
            item.pustakawanPemeriksa || state.activePustakawanActor,
        };
        state.submissions = await Store.updateSubmission(
          updated,
          state.submissions
        );
        showToast(`Tiket ${id} mulai diperiksa.`);
        renderAll();
      } else if (action === "toggle-acc") {
        if (state.staffRole !== "kabiro") return;
        const nextAcc = !item.kabiroAcc;
        const updated = {
          ...item,
          kabiroAcc: nextAcc,
          kabiroAccAt: nextAcc ? new Date().toISOString() : null,
        };
        state.submissions = await Store.updateSubmission(
          updated,
          state.submissions
        );
        showToast(
          nextAcc
            ? `ACC Kepala Biro disahkan untuk ${id}.`
            : `ACC Kepala Biro dibatalkan untuk ${id}.`
        );
        renderAll();
      }
    });

    // Report Panel Controls & Exports
    el("btnReportDaily").addEventListener("click", () => {
      state.reportMode = "daily";
      renderReportPanel();
    });
    el("btnReportAll").addEventListener("click", () => {
      state.reportMode = "all";
      renderReportPanel();
    });
    el("reportDateInput").addEventListener("change", (e) => {
      state.reportDate = e.target.value || U.todayStr();
      renderReportPanel();
    });

    el("btnExportProposal").addEventListener("click", () => {
      Exp.downloadExcelCategory(
        "PROPOSAL",
        getFilteredReportLists(),
        state.reportMode,
        state.reportDate
      );
    });
    el("btnExportSkripsi").addEventListener("click", () => {
      Exp.downloadExcelCategory(
        "SKRIPSI_S1",
        getFilteredReportLists(),
        state.reportMode,
        state.reportDate
      );
    });
    el("btnExportTesis").addEventListener("click", () => {
      Exp.downloadExcelCategory(
        "TESIS_S2",
        getFilteredReportLists(),
        state.reportMode,
        state.reportDate
      );
    });
    el("btnExportSlaDoc").addEventListener("click", () => {
      const lists = getFilteredReportLists();
      const metrics = {
        proposal: U.computeCategoryMetrics(lists.proposal, true),
        skripsi: U.computeCategoryMetrics(lists.skripsi, false),
        tesis: U.computeCategoryMetrics(lists.tesis, false),
      };
      Exp.downloadOfficialSlaDoc(
        lists,
        metrics,
        state.reportMode,
        state.reportDate
      );
    });

    // Verify Modal Events
    el("btnCloseVerifyModal").addEventListener("click", () =>
      el("verifyModal").classList.add("hidden")
    );
    el("btnCancelVerify").addEventListener("click", () =>
      el("verifyModal").classList.add("hidden")
    );
    el("verifySim").addEventListener("input", updateVerifyAutoPreview);
    el("verifyAi").addEventListener("input", updateVerifyAutoPreview);
    el("verifyPdfInput").addEventListener("change", (e) => {
      const f = e.target.files && e.target.files[0];
      if (!f) return;
      state.verifyPdfFile = f;
      el("verifyPdfStatus").textContent = `File PDF siap dilampirkan: ${f.name}`;
      el("verifyPdfStatus").classList.remove("hidden");
    });

    el("verifyForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      const item = state.submissions.find((s) => s.id === state.verifyItemId);
      if (!item) return;

      const simVal = Number(el("verifySim").value);
      const aiVal = Number(el("verifyAi").value);
      const evalRes = U.evaluateEligibility(
        item.jenisKarya,
        item.jenjang,
        simVal,
        aiVal
      );

      const saveBtn = el("btnSaveVerify");
      saveBtn.disabled = true;
      saveBtn.textContent = "Menyimpan...";

      try {
        let pdfName =
          item.turnitinPdfName ||
          `Hasil_Turnitin_${item.namaMahasiswa.replace(/\s+/g, "_")}.pdf`;
        let pdfUrl = item.turnitinPdfUrl || null;
        if (state.verifyPdfFile) {
          const uploaded = await Store.uploadFile(
            "turnitin-pdf",
            item.id,
            state.verifyPdfFile
          );
          pdfName = uploaded.name;
          pdfUrl = uploaded.url;
        }

        const nowIso = new Date().toISOString();
        const updated = {
          ...item,
          startedAt: item.startedAt || item.submittedAt || nowIso,
          completedAt: nowIso,
          pustakawanPemeriksa: el("verifyPemeriksa").value,
          status: "Selesai",
          hasilLulus: evalRes.passed,
          similarity: simVal,
          aiScore: aiVal,
          catatanAdmin: el("verifyCatatan").value.trim() || evalRes.reason,
          turnitinPdfName: pdfName,
          turnitinPdfUrl: pdfUrl,
        };

        state.submissions = await Store.updateSubmission(
          updated,
          state.submissions
        );
        el("verifyModal").classList.add("hidden");
        renderAll();
        openEmailModal(updated.id);
        showToast("Hasil Turnitin tersimpan!");
      } catch (err) {
        showToast(`Gagal menyimpan hasil: ${err.message}`);
      } finally {
        saveBtn.disabled = false;
        saveBtn.textContent = "Simpan Hasil & Siapkan Email";
      }
    });

    // Email Modal Events
    el("btnCloseEmailModal").addEventListener("click", () =>
      el("emailModal").classList.add("hidden")
    );
    el("btnCopyEmailBody").addEventListener("click", async () => {
      const text = el("emailBodyText").value;
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(text);
        } else {
          el("emailBodyText").select();
          document.execCommand("copy");
        }
        el("emailCopiedToast").classList.remove("hidden");
        setTimeout(() => el("emailCopiedToast").classList.add("hidden"), 2500);
      } catch (err) {
        console.error(err);
      }
    });
    el("btnDownloadEmailPdf").addEventListener("click", () => {
      const item = state.submissions.find((s) => s.id === state.emailItemId);
      if (item) Exp.downloadTurnitinPdf(item);
    });
    el("btnDispatchGmail").addEventListener("click", async () => {
      const item = state.submissions.find((s) => s.id === state.emailItemId);
      if (!item) return;
      const draft = U.buildEmailDraft(item);
      Exp.downloadTurnitinPdf(item);
      const updated = { ...item, emailSentAt: new Date().toISOString() };
      state.submissions = await Store.updateSubmission(
        updated,
        state.submissions
      );
      const gmailUrl = `https://mail.google.com/mail/?view=cm&fs=1&authuser=${encodeURIComponent(
        "perpustakaan@usni.ac.id"
      )}&to=${encodeURIComponent(item.email)}&su=${encodeURIComponent(
        draft.subject
      )}&body=${encodeURIComponent(draft.body)}`;
      window.open(gmailUrl, "_blank", "noopener,noreferrer");
      renderAll();
    });

    // Supabase Config Modal Events
    el("btnOpenDbModal").addEventListener("click", () => {
      const localCfg = window.BPPP.getLocalSupabaseConfig();
      el("cfgSupabaseUrl").value = (localCfg && localCfg.url) || "";
      el("cfgSupabaseKey").value = (localCfg && localCfg.anonKey) || "";
      updateDbStatusUI();
      el("dbModal").classList.remove("hidden");
    });
    el("btnCloseDbModal").addEventListener("click", () =>
      el("dbModal").classList.add("hidden")
    );
    el("btnResetDbConfig").addEventListener("click", async () => {
      window.BPPP.clearLocalSupabaseConfig();
      await Store.init();
      const data = await Store.fetchAllData();
      state.accounts = data.accounts;
      state.submissions = data.submissions;
      updateDbStatusUI();
      el("dbModal").classList.add("hidden");
      showToast("Beralih ke Mode Lokal (localStorage).");
      renderAll();
    });
    el("dbConfigForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      const url = el("cfgSupabaseUrl").value.trim();
      const key = el("cfgSupabaseKey").value.trim();
      if (!url || !key) {
        showToast("Isi Project URL dan Anon Key Supabase terlebih dahulu.");
        return;
      }
      window.BPPP.saveLocalSupabaseConfig(url, key);
      const res = await Store.init();
      const data = await Store.fetchAllData();
      state.accounts = data.accounts;
      state.submissions = data.submissions;
      updateDbStatusUI();
      el("dbModal").classList.add("hidden");
      showToast(
        res.online
          ? "Berhasil terhubung ke Supabase!"
          : "Gagal terhubung ke Supabase. Pastikan URL, Key, dan schema.sql sudah dijalankan."
      );
      renderAll();
    });
  }

  // ==========================================================================
  // INISIALISASI APLIKASI
  // ==========================================================================
  async function boot() {
    populateFakultasProdi(
      el("regFakultas"),
      el("regProdi"),
      "Fakultas Teknik",
      "Teknik Industri"
    );
    populateFakultasProdi(
      el("sfFakultas"),
      el("sfProdi"),
      "Fakultas Teknik",
      "Teknik Industri"
    );

    const pemeriksaOptions = window.BPPP.PUSTAKAWAN_PEMERIKSA.map((nama) => ({
      value: nama,
      label: `Petugas: ${nama}`,
    }));
    populateSelect(
      el("activePustakawanSelect"),
      pemeriksaOptions,
      state.activePustakawanActor
    );
    populateSelect(
      el("filterPemeriksa"),
      [
        { value: "ALL", label: "Semua Pustakawan Pemeriksa" },
        ...window.BPPP.PUSTAKAWAN_PEMERIKSA.map((n) => ({ value: n, label: n })),
      ],
      "ALL"
    );
    populateSelect(
      el("verifyPemeriksa"),
      window.BPPP.PUSTAKAWAN_PEMERIKSA.map((n) => ({ value: n, label: n })),
      state.activePustakawanActor
    );

    bindEvents();
    updateClockWib();
    setInterval(updateClockWib, 30000);

    await Store.init();
    updateDbStatusUI();
    const data = await Store.fetchAllData();
    state.accounts = data.accounts;
    state.submissions = data.submissions;

    if (state.loggedInStudent) {
      syncStudentFormFromProfile();
    }
    renderAll();
  }

  document.addEventListener("DOMContentLoaded", boot);
})();
