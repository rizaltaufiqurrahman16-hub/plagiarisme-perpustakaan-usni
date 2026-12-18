/**
 * Utilitas Waktu, Perhitungan SLA (1 Hari Kerja), Validasi SK Rektor 044/2026,
 * Statistik Kategori, Draf Email Resmi, dan Pesan WhatsApp BPPP USNI.
 */
window.BPPP = window.BPPP || {};

window.BPPP.Utils = (function () {
  function escapeHtml(value) {
    return String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function todayStr() {
    const d = new Date();
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const dd = String(d.getDate()).padStart(2, "0");
    return `${yyyy}-${mm}-${dd}`;
  }

  function currentMonthStr() {
    return todayStr().slice(0, 7); // YYYY-MM
  }

  function formatTimeHM(isoString) {
    if (!isoString) return "-";
    const d = new Date(isoString);
    if (Number.isNaN(d.getTime())) return "-";
    return d.toLocaleTimeString("id-ID", {
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  function formatReportPeriodLabel(reportFilter) {
    const mode = reportFilter.mode || "daily";
    const fakSuffix =
      reportFilter.fakultas && reportFilter.fakultas !== "ALL"
        ? ` — ${reportFilter.fakultas}`
        : "";

    if (mode === "daily") {
      const d = new Date(`${reportFilter.date}T00:00:00`);
      const text = Number.isNaN(d.getTime())
        ? reportFilter.date
        : d.toLocaleDateString("id-ID", {
            day: "numeric",
            month: "long",
            year: "numeric",
          });
      return `${text}${fakSuffix}`;
    }
    if (mode === "monthly") {
      const [y, m] = String(reportFilter.month || currentMonthStr()).split("-");
      const d = new Date(Number(y), Number(m) - 1, 1);
      const text = Number.isNaN(d.getTime())
        ? reportFilter.month
        : d.toLocaleDateString("id-ID", { month: "long", year: "numeric" });
      return `Bulan ${text}${fakSuffix}`;
    }
    if (mode === "range") {
      return `${reportFilter.startDate || "-"} s.d. ${reportFilter.endDate || "-"}${fakSuffix}`;
    }
    return `Semua Periode Layanan 2026/2027${fakSuffix}`;
  }

  function formatReportFileSuffix(reportFilter) {
    const mode = reportFilter.mode || "daily";
    if (mode === "daily") return reportFilter.date || todayStr();
    if (mode === "monthly") return `Bulan_${reportFilter.month || currentMonthStr()}`;
    if (mode === "range") return `${reportFilter.startDate || ""}_sd_${reportFilter.endDate || ""}`;
    return "Semua_Periode";
  }

  function calculateWorkingDurationMinutes(startIso, endIso) {
    if (!startIso || !endIso) return null;
    const start = new Date(startIso);
    const end = new Date(endIso);
    if (
      Number.isNaN(start.getTime()) ||
      Number.isNaN(end.getTime()) ||
      end <= start
    ) {
      return 1;
    }
    let minutes = 0;
    const cursor = new Date(start);
    while (cursor < end) {
      const day = cursor.getDay();
      if (day !== 0 && day !== 6) {
        minutes += 1;
      }
      cursor.setMinutes(cursor.getMinutes() + 1);
      if (minutes > 10080) break;
    }
    return Math.max(1, minutes);
  }

  function formatDurationLabel(minutes) {
    if (minutes === null || minutes === undefined) return "-";
    if (minutes < 60) return `${minutes} mnt`;
    const hours = Math.floor(minutes / 60);
    const rem = minutes % 60;
    return rem > 0 ? `${hours} jam ${rem} mnt` : `${hours} jam`;
  }

  // Target SLA: Maksimal 1 Hari Kerja (<= 1440 menit hari kerja)
  function evaluateSlaStatus(minutes) {
    if (minutes === null || minutes === undefined) {
      return { met: null, label: "Target ≤ 1 Hari Kerja" };
    }
    const met = minutes <= 1440;
    return {
      met,
      label: met ? "Memenuhi SLA (≤ 1 Hr)" : "Melebihi SLA (> 1 Hr)",
    };
  }

  // Aturan Kelulusan Sesuai SK Rektor No. 044/SK/R-USNI/VIII/2026:
  // - Proposal: Otomatis Lulus berapapun persentasenya sebagai acuan penulisan
  // - Skripsi (S1): Maksimal Similarity <= 30% dan AI <= 30%
  // - Tesis (S2): Maksimal Similarity <= 20% dan AI <= 20%
  function evaluateEligibility(jenisKarya, jenjang, similarity, aiScore) {
    const sim = Number(similarity);
    const ai = Number(aiScore);
    const isProposal = String(jenisKarya || "")
      .toLowerCase()
      .includes("proposal");

    if (isProposal) {
      return {
        passed: true,
        limit: null,
        reason:
          "Proposal langsung dinyatakan LULUS sebagai acuan penulisan (tanpa batas ambang revisi).",
      };
    }

    const isS2 =
      jenjang === "S2" || String(jenisKarya || "").toLowerCase() === "tesis";
    const limit = isS2 ? 20 : 30;
    const passed = sim <= limit && ai <= limit;

    if (passed) {
      return {
        passed: true,
        limit,
        reason: `Lolos uji Turnitin sesuai SK Rektor No. 044/SK/R-USNI/VIII/2026 (Similarity ≤ ${limit}% dan Indikasi AI ≤ ${limit}%).`,
      };
    }

    const failedParts = [];
    if (sim > limit) failedParts.push(`Similarity ${sim}% > ${limit}%`);
    if (ai > limit) failedParts.push(`Indikasi AI ${ai}% > ${limit}%`);

    return {
      passed: false,
      limit,
      reason: `Belum Lulus (${failedParts.join(" & ")}). Wajib diperbaiki dan dikirimkan ulang.`,
    };
  }

  function computeCategoryMetrics(items, isProposalCategory) {
    const total = items.length;
    const completed = items.filter((i) => i.status === "Selesai");
    const passed = isProposalCategory
      ? completed.length
      : completed.filter((i) => i.hasilLulus === true).length;
    const revise = isProposalCategory
      ? 0
      : completed.filter((i) => i.hasilLulus === false).length;

    const simValues = completed
      .map((i) => Number(i.similarity))
      .filter((v) => !Number.isNaN(v));
    const avgSim =
      simValues.length > 0
        ? (simValues.reduce((a, b) => a + b, 0) / simValues.length).toFixed(1)
        : "0.0";

    const durations = completed
      .map((i) =>
        calculateWorkingDurationMinutes(
          i.startedAt || i.submittedAt,
          i.completedAt
        )
      )
      .filter((d) => d !== null);
    const metSlaCount = durations.filter((d) => d <= 1440).length;
    const notMetSlaCount = durations.length - metSlaCount;
    const slaPercent =
      durations.length > 0
        ? ((metSlaCount / durations.length) * 100).toFixed(2).replace(".", ",")
        : "100,00";

    return {
      total,
      completedCount: completed.length,
      passed,
      revise,
      avgSim,
      measuredSla: durations.length,
      metSlaCount,
      notMetSlaCount,
      slaPercent,
    };
  }

  function buildEmailDraft(item) {
    const isProposal = String(item.jenisKarya || "")
      .toLowerCase()
      .includes("proposal");

    let mainMessage = "";
    if (isProposal) {
      mainMessage = `BERIKUT HASIL PENGECEKAN TURNITIN PROPOSAL (Similarity: ${item.similarity}%, Indikasi AI: ${item.aiScore}%) DAN ANDA SUDAH LOLOS UJI TURNITIN SEBAGAI ACUAN PENULISAN (BATAS LOLOS UJI TURNITIN SKRIPSI ADALAH 30% DAN TESIS 20% SESUAI SK REKTOR USNI NOMOR 044/SK/R-USNI/VIII/2026).`;
    } else if (item.hasilLulus) {
      mainMessage = `BERIKUT HASIL PENGECEKAN TURNITIN (Similarity: ${item.similarity}%, Indikasi AI: ${item.aiScore}%) DAN ANDA SUDAH LOLOS UJI TURNITIN DIKARENAKAN BATAS LOLOS UJI TURNITIN ADALAH 30% SKRIPSI DAN TESIS 20% (SK REKTOR USNI NOMOR 044/SK/R-USNI/VIII/2026). SILAKAN AMBIL SURAT BEBAS PLAGIASI DI PERPUSTAKAAN YA. DAN KONFIRMASI KE WA PERPUSTAKAAN (0819-3413-5086)`;
    } else {
      mainMessage = `BERIKUT HASIL PENGECEKAN TURNITIN (Similarity: ${item.similarity}%, Indikasi AI: ${item.aiScore}%) DAN ANDA BELUM LOLOS UJI TURNITIN DIKARENAKAN BATAS LOLOS UJI TURNITIN ADALAH 30% SKRIPSI DAN TESIS 20% (SK REKTOR USNI NOMOR 044/SK/R-USNI/VIII/2026). DI MOHON DI PERBAIKI DAN DIKONSULTASIKAN KEMBALI KE DOSEN PEMBIMBING AGAR PERSENTASENYA DAPAT MENURUN.`;
    }

    const subject = "Hasil Uji Turnitin";
    const body = `${mainMessage}\n\nDetail Pemeriksaan (${item.id} - ${item.namaMahasiswa} / ${item.nim}):\n- Jenis Karya: ${item.jenisKarya} (${item.jenjang})\n- Pustakawan Pemeriksa: ${item.pustakawanPemeriksa || "-"}\n- Lampiran Hasil PDF: ${item.turnitinPdfName || `Hasil_Turnitin_${item.nim}.pdf`}\n\nSebagai upaya peningkatan mutu layanan, kami mohon kesediaan Kakak untuk mengisi link survei layanan Perpustakaan USNI.\n\nhttps://bit.ly/SurveiPerpustakaanUSNI\n\nTERIMAKASIH\n--\nKnowledge and Library Center Bureau of Satya Negara Indonesia University (USNI)\nPERPUSTAKAAN Universitas Satya Negara Indonesia\nJalan Arteri Pondok Indah No 11 Jakarta Selatan\nPhone Number : (021) 739 8393\nFax Number : (021) 720 0352\nWhatsapp Number : 081934135086\nOpening Hours\nMonday - Friday : Open : 08.00 | Break : 12.00 - 13.00 | Close : 19.00`;

    return { subject, body };
  }

  function normalizeWaPhone(rawPhone) {
    let digits = String(rawPhone || "").replace(/[^0-9]/g, "");
    if (!digits) return "";
    if (digits.startsWith("0")) digits = "62" + digits.slice(1);
    else if (!digits.startsWith("62")) digits = "62" + digits;
    return digits;
  }

  function buildWhatsAppNotificationUrl(item) {
    const phone = normalizeWaPhone(item.noHp);
    if (!phone) return null;
    const isProposal = String(item.jenisKarya || "")
      .toLowerCase()
      .includes("proposal");

    let statusNote = "";
    if (isProposal) {
      statusNote = `Status: *LULUS (Acuan Penulisan Proposal)*.\nSilakan masuk ke Portal Layanan BPPP USNI untuk mengisi survei kepuasan dan mengunduh PDF hasil Turnitin.`;
    } else if (item.hasilLulus) {
      statusNote = `Status: *LOLOS UJI TURNITIN* (SK Rektor No. 044/SK/R-USNI/VIII/2026).\nSilakan masuk ke Portal Layanan BPPP USNI untuk mengisi survei kepuasan dan mengunduh PDF hasil Turnitin. Surat Pernyataan Bebas Plagiarisme fisik (bertanda tangan) dapat diambil secara langsung di Perpustakaan USNI.`;
    } else {
      statusNote = `Status: *BELUM LOLOS UJI TURNITIN*.\nMohon diperbaiki dan dikonsultasikan kembali dengan dosen pembimbing, lalu unggah ulang naskah revisi melalui Portal Layanan BPPP USNI.`;
    }

    const portalLink =
      window.location.protocol === "http:" || window.location.protocol === "https:"
        ? `\nPortal: ${window.location.origin}`
        : "";

    const text = `Halo ${item.namaMahasiswa} (NIM: ${item.nim}),\n\nHasil pengecekan Turnitin Anda oleh BPPP USNI telah selesai:\n• Kode Tiket: ${item.id}\n• Kategori: ${item.jenisKarya} (${item.jenjang})\n• Similarity: ${item.similarity}% | Indikasi AI: ${item.aiScore}%\n• Pemeriksa: ${item.pustakawanPemeriksa || "-"}\n\n${statusNote}${portalLink}\n\nTerima kasih,\nPerpustakaan Universitas Satya Negara Indonesia (BPPP USNI)`;

    return `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
  }

  return {
    escapeHtml,
    todayStr,
    currentMonthStr,
    formatTimeHM,
    formatReportPeriodLabel,
    formatReportFileSuffix,
    calculateWorkingDurationMinutes,
    formatDurationLabel,
    evaluateSlaStatus,
    evaluateEligibility,
    computeCategoryMetrics,
    buildEmailDraft,
    normalizeWaPhone,
    buildWhatsAppNotificationUrl,
  };
})();
