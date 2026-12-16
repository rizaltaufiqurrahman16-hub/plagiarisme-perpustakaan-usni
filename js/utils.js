/**
 * Utilitas Waktu, Perhitungan SLA (1 Hari Kerja), Validasi SK Rektor 044/2026,
 * Statistik Kategori, dan Generator Draf Email Resmi BPPP USNI.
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

  function formatTimeHM(isoString) {
    if (!isoString) return "-";
    const d = new Date(isoString);
    if (Number.isNaN(d.getTime())) return "-";
    return d.toLocaleTimeString("id-ID", {
      hour: "2-digit",
      minute: "2-digit",
    });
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
        reason: `Lolos uji Turnitin sesuai SK Rektor No. 044/SK/R-USNI/VIII/2026 (batas maksimal ${limit}%).`,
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
      mainMessage = `BERIKUT HASIL PENGECEKAN TURNITIN (Similarity: ${item.similarity}%, Indikasi AI: ${item.aiScore}%) DAN ANDA SUDAH LOLOS UJI TURNITIN DIKARENAKAN BATAS LOLOS UJI TURNITIN ADALAH 30% SKRIPSI DAN TESIS 20% (SK REKTOR USNI NOMOR 044/SK/R-USNI/VIII/2026). SILAHKAN AMBIL SURAT BEBAS PLAGIASI DI PERPUSTAKAAN YA. DAN KONFIRMASI KE WA PERPUSTAKAAN (0819-3413-5086)`;
    } else {
      mainMessage = `BERIKUT HASIL PENGECEKAN TURNITIN (Similarity: ${item.similarity}%, Indikasi AI: ${item.aiScore}%) DAN ANDA BELUM LOLOS UJI TURNITIN DIKARENAKAN BATAS LOLOS UJI TURNITIN ADALAH 30% SKRIPSI DAN TESIS 20% (SK REKTOR USNI NOMOR 044/SK/R-USNI/VIII/2026). DI MOHON DI PERBAIKI DAN DIKONSULTASIKAN KEMBALI KE DOSEN PEMBIMBING AGAR PERSENTASENYA DAPAT MENURUN.`;
    }

    const subject = "Hasil Uji Turnitin";
    const body = `${mainMessage}\n\nDetail Pemeriksaan (${item.id} - ${item.namaMahasiswa} / ${item.nim}):\n- Jenis Karya: ${item.jenisKarya} (${item.jenjang})\n- Pustakawan Pemeriksa: ${item.pustakawanPemeriksa || "-"}\n- Lampiran Hasil PDF: ${item.turnitinPdfName || `Hasil_Turnitin_${item.nim}.pdf`}\n\nSebagai upaya peningkatan mutu layanan, kami mohon kesediaan Kakak untuk mengisi link survei layanan Perpustakaan USNI.\n\nhttps://bit.ly/SurveiPerpustakaanUSNI\n\nTERIMAKASIH\n--\nKnowledge and Library Center Bureau of Satya Negara Indonesia University (USNI)\nPERPUSTAKAAN Universitas Satya Negara Indonesia\nJalan Arteri Pondok Indah No 11 Jakarta Selatan\nPhone Number : (021) 739 8393\nFax Number : (021) 720 0352\nWhatsapp Number : 081934135086\nOpening Hours\nMonday - Friday : Open : 08.00 | Break : 12.00 - 13.00 | Close : 19.00`;

    return { subject, body };
  }

  return {
    escapeHtml,
    todayStr,
    formatTimeHM,
    calculateWorkingDurationMinutes,
    formatDurationLabel,
    evaluateSlaStatus,
    evaluateEligibility,
    computeCategoryMetrics,
    buildEmailDraft,
  };
})();
