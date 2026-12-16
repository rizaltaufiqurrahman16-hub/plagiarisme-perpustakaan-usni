/**
 * Modul Ekspor Dokumen Resmi & Unduhan File — BPPP USNI
 * - Unduh Naskah Word, Bukti ACC, & PDF Hasil Turnitin
 * - Unduh Surat Pernyataan Bebas Plagiarisme (.doc) khusus S1 & S2 Lulus
 * - Unduh Rekap Excel (.xls) terpisah (Proposal, Skripsi S1, Tesis S2)
 * - Unduh Laporan Lengkap SLA Landscape (.doc) dengan blok tanda tangan pejabat
 */
window.BPPP = window.BPPP || {};

window.BPPP.Export = (function () {
  function triggerLinkDownload(href, filename) {
    const a = document.createElement("a");
    a.href = href;
    a.download = filename;
    if (/^https?:\/\//i.test(href)) {
      a.target = "_blank";
      a.rel = "noopener noreferrer";
    }
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }

  function triggerBlobDownload(content, mimeType, filename) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    triggerLinkDownload(url, filename);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function downloadWordFile(item) {
    if (item.wordFileUrl) {
      triggerLinkDownload(
        item.wordFileUrl,
        item.wordFileName || `${item.nim}_Naskah.docx`
      );
      return;
    }
    const content = `NASKAH KARYA ILMIAH MAHASISWA USNI\nNama: ${item.namaMahasiswa}\nNIM: ${item.nim}\nKategori: ${item.jenisKarya} (${item.jenjang})\nJudul: ${item.judul}\n`;
    triggerBlobDownload(
      content,
      "application/msword",
      item.wordFileName || `${item.nim}_Naskah.doc`
    );
  }

  function downloadAccFile(item) {
    if (!item.accFileName) return;
    if (item.accFileUrl) {
      triggerLinkDownload(item.accFileUrl, item.accFileName);
      return;
    }
    const accSummary = `LEMBAR PERSETUJUAN / BUKTI ACC DOSEN PEMBIMBING - BPPP USNI\nTiket: ${item.id}\nMahasiswa: ${item.namaMahasiswa} (${item.nim})\nProgram Studi: ${item.prodi} (${item.jenjang})\nJudul Karya Ilmiah: ${item.judul}\nDosen Pembimbing 1: ${item.dosen1}\nDosen Pembimbing 2: ${item.dosen2 || "-"}\nNama Lampiran: ${item.accFileName}\n`;
    triggerBlobDownload(
      accSummary,
      "application/pdf",
      item.accFileName || `Bukti_ACC_${item.nim}.pdf`
    );
  }

  function downloadTurnitinPdf(item) {
    if (item.turnitinPdfUrl) {
      triggerLinkDownload(
        item.turnitinPdfUrl,
        item.turnitinPdfName || `Hasil_Turnitin_${item.nim}.pdf`
      );
      return;
    }
    const content = `LAPORAN HASIL UJI TURNITIN - BPPP USNI\nKode Tiket: ${item.id}\nMahasiswa: ${item.namaMahasiswa} (${item.nim})\nKategori: ${item.jenisKarya} (${item.jenjang})\nJudul: ${item.judul}\nPustakawan Pemeriksa: ${item.pustakawanPemeriksa || "-"}\nSimilarity Index: ${item.similarity ?? "-"}%\nIndikasi AI: ${item.aiScore ?? "-"}%\nStatus: ${item.hasilLulus ? "LULUS" : "BELUM LULUS"}\n`;
    triggerBlobDownload(
      content,
      "application/pdf",
      item.turnitinPdfName || `Hasil_Turnitin_${item.nim}.pdf`
    );
  }

  function downloadSuratBebasPlagiasi(item) {
    const isProposal = String(item.jenisKarya || "")
      .toLowerCase()
      .includes("proposal");
    if (isProposal || !item.hasilLulus) return;

    const U = window.BPPP.Utils;
    const refDate = item.completedAt
      ? new Date(item.completedAt)
      : new Date(item.tanggal || Date.now());
    const hariTanggalStr = Number.isNaN(refDate.getTime())
      ? item.tanggal || "-"
      : refDate.toLocaleDateString("id-ID", {
          weekday: "long",
          day: "numeric",
          month: "long",
          year: "numeric",
        });

    const jenisLabel =
      item.jenjang === "S2" ||
      String(item.jenisKarya || "").toLowerCase() === "tesis"
        ? "Tesis"
        : "Skripsi";

    const kontakStr = [item.noHp, item.email].filter(Boolean).join(" / ");

    const suratHtml = `
      <html xmlns:o="urn:schemas-microsoft-com:office:office"
            xmlns:w="urn:schemas-microsoft-com:office:word"
            xmlns="http://www.w3.org/TR/REC-html40">
      <head>
        <meta charset="utf-8" />
        <title>Surat Pernyataan Bebas Plagiarisme - ${U.escapeHtml(item.namaMahasiswa)}</title>
        <style>
          @page Section1 {
            size: 21.0cm 29.7cm;
            margin: 2.0cm 2.2cm 2.0cm 2.2cm;
          }
          div.Section1 { page: Section1; }
          body { font-family: "Times New Roman", Times, serif; font-size: 12pt; color: #000000; line-height: 1.5; }
          .header-box { text-align: center; border-bottom: 3px double #000000; padding-bottom: 10px; margin-bottom: 22px; }
          .header-title { font-size: 14pt; font-weight: bold; letter-spacing: 0.4px; margin: 0; }
          .header-sub { font-size: 12pt; font-weight: bold; margin: 4px 0 0 0; }
          table.biodata { width: 100%; border-collapse: collapse; margin: 14px 0 18px 18px; font-size: 12pt; }
          table.biodata td { padding: 4px 4px; vertical-align: top; }
          p.body-text { text-align: justify; margin: 12px 0; }
          .ttd-wrap { margin-top: 34px; width: 100%; }
          .note-box { margin-top: 36px; font-size: 10.5pt; font-style: italic; }
        </style>
      </head>
      <body>
        <div class="Section1">
          <div class="header-box">
            <p class="header-title">SURAT PERNYATAAN BEBAS PLAGIARISME</p>
            <p class="header-sub">Biro Pusat Pengetahuan dan Perpustakaan Universitas Satya Negara Indonesia</p>
          </div>

          <p class="body-text">Saya yang bertanda tangan di bawah ini menyatakan bahwa:</p>

          <table class="biodata">
            <tr><td width="150">Nama</td><td width="15">:</td><td><strong>${U.escapeHtml(item.namaMahasiswa)}</strong></td></tr>
            <tr><td>NIM</td><td>:</td><td>${U.escapeHtml(item.nim)}</td></tr>
            <tr><td>Fakultas</td><td>:</td><td>${U.escapeHtml(item.fakultas)}</td></tr>
            <tr><td>Prodi/Jurusan</td><td>:</td><td>${U.escapeHtml(item.prodi)}</td></tr>
            <tr><td>No Tlp/Email</td><td>:</td><td>${U.escapeHtml(kontakStr)}</td></tr>
            <tr><td>Hari/Tanggal</td><td>:</td><td>${U.escapeHtml(hariTanggalStr)}</td></tr>
          </table>

          <p class="body-text">
            Dengan ini menyatakan bahwa judul artikel ${jenisLabel} <strong>&ldquo;${U.escapeHtml(item.judul)}&rdquo;</strong> benar bebas dari plagiat (Hasil Similarity: ${item.similarity}% &amp; Indikasi AI: ${item.aiScore}%), dan apabila pernyataan ini terbukti tidak benar, maka saya bersedia menerima sanksi sesuai ketentuan yang berlaku.
          </p>

          <p class="body-text">
            Demikian surat pernyataan ini saya buat untuk dipergunakan sebagaimana mestinya.
          </p>

          <table class="ttd-wrap" border="0">
            <tr>
              <td width="48%" valign="top" align="center">
                <br/>
                Yang Menyatakan,<br/>
                Mahasiswa<br/><br/><br/><br/>
                <strong><u>${U.escapeHtml(item.namaMahasiswa)}</u></strong><br/>
                NIM. ${U.escapeHtml(item.nim)}
              </td>
              <td width="52%" valign="top" align="center">
                Tim Verifikasi<br/>
                Kepala Biro Pusat Pengetahuan dan Perpustakaan<br/><br/><br/><br/>
                <strong><u>Febri Nurul Huda, S.IP, MM</u></strong><br/>
                NIP. 05.U03.10.15.000147
              </td>
            </tr>
          </table>

          <div class="note-box">
            Note : Form ini untuk lampiran pengecekan syarat sidang skripsi/tesis
          </div>
        </div>
      </body>
      </html>
    `;

    triggerBlobDownload(
      suratHtml,
      "application/msword",
      `Surat_Bebas_Plagiarisme_${item.nim}_${item.namaMahasiswa.replace(/\s+/g, "_")}.doc`
    );
  }

  function downloadExcelCategory(categoryKey, lists, reportMode, reportDate) {
    const U = window.BPPP.Utils;
    const map = {
      PROPOSAL: { title: "PROPOSAL SKRIPSI / TESIS", rows: lists.proposal },
      SKRIPSI_S1: { title: "SKRIPSI PROGRAM SARJANA (S1)", rows: lists.skripsi },
      TESIS_S2: { title: "TESIS PROGRAM MAGISTER (S2)", rows: lists.tesis },
    };
    const target = map[categoryKey];
    if (!target) return;

    const tableRows = target.rows
      .map((r, idx) => {
        const durMin = U.calculateWorkingDurationMinutes(
          r.startedAt || r.submittedAt,
          r.completedAt
        );
        const slaObj = U.evaluateSlaStatus(durMin);
        const statusText =
          r.status === "Selesai"
            ? r.hasilLulus
              ? "Selesai - Lulus"
              : "Selesai - Belum Lulus"
            : r.status;
        return `<tr>
          <td>${idx + 1}</td>
          <td>${U.escapeHtml(r.namaMahasiswa)}</td>
          <td>'${U.escapeHtml(r.nim)}</td>
          <td>${U.escapeHtml(r.fakultas)}</td>
          <td>${U.escapeHtml(r.prodi)}</td>
          <td>${U.escapeHtml(r.judul)}</td>
          <td>${U.escapeHtml(r.pustakawanPemeriksa || "-")}</td>
          <td>${r.kabiroAcc ? `ACC (${U.formatTimeHM(r.kabiroAccAt)})` : "Menunggu ACC"}</td>
          <td>${r.similarity !== null ? r.similarity + "%" : "-"}</td>
          <td>${r.aiScore !== null ? r.aiScore + "%" : "-"}</td>
          <td>${U.escapeHtml(statusText)}</td>
          <td>${U.formatTimeHM(r.startedAt || r.submittedAt)}</td>
          <td>${U.formatTimeHM(r.completedAt)}</td>
          <td>${U.formatDurationLabel(durMin)}</td>
          <td>1 Hari Kerja</td>
          <td>${U.escapeHtml(slaObj.label)}</td>
        </tr>`;
      })
      .join("");

    const html = `
      <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel">
      <head><meta charset="utf-8" /></head>
      <body>
        <h3>REKAPITULASI LAYANAN CEK PLAGIARISME TURNITIN — ${target.title}</h3>
        <p>Biro Pusat Pengetahuan dan Perpustakaan (BPPP) USNI • Periode: ${
          reportMode === "daily" ? reportDate : "Semua Periode"
        }</p>
        <table border="1" cellpadding="6" cellspacing="0">
          <thead>
            <tr style="background:#0F3D7A;color:#ffffff;font-weight:bold;">
              <th>No</th><th>Nama Mahasiswa</th><th>NIM</th><th>Fakultas</th>
              <th>Program Studi</th><th>Judul</th><th>Pustakawan Pemeriksa</th>
              <th>ACC Kabiro BPPP</th><th>Hasil Similarity (%)</th><th>Indikasi AI (%)</th>
              <th>Status</th><th>Mulai Penanganan</th><th>Selesai</th>
              <th>Durasi</th><th>SLA</th><th>Status SLA</th>
            </tr>
          </thead>
          <tbody>
            ${
              tableRows ||
              '<tr><td colspan="16" align="center">Tidak ada data pada periode ini</td></tr>'
            }
          </tbody>
        </table>
      </body>
      </html>
    `;

    triggerBlobDownload(
      html,
      "application/vnd.ms-excel",
      `Rekap_${categoryKey}_${reportMode === "daily" ? reportDate : "Semua"}.xls`
    );
  }

  function downloadOfficialSlaDoc(lists, metrics, reportMode, reportDate) {
    const U = window.BPPP.Utils;
    const periodeText =
      reportMode === "daily"
        ? new Date(reportDate).toLocaleDateString("id-ID", {
            day: "numeric",
            month: "long",
            year: "numeric",
          })
        : "Semua Periode Layanan 2026/2027";

    const renderDetailRows = (list) => {
      if (list.length === 0) {
        return '<tr><td colspan="14" align="center">Tidak ada data naskah pada periode pelaporan ini.</td></tr>';
      }
      return list
        .map((r, idx) => {
          const durMin = U.calculateWorkingDurationMinutes(
            r.startedAt || r.submittedAt,
            r.completedAt
          );
          const slaObj = U.evaluateSlaStatus(durMin);
          const statusStr =
            r.status === "Selesai"
              ? r.hasilLulus
                ? "Lulus"
                : "Belum Lulus"
              : r.status;
          const accKabiroStr = r.kabiroAcc
            ? `ACC (${U.formatTimeHM(r.kabiroAccAt)})`
            : "Menunggu ACC";
          return `<tr>
            <td align="center">${idx + 1}</td>
            <td>${U.escapeHtml(r.namaMahasiswa)}</td>
            <td align="center">${U.escapeHtml(r.nim)}</td>
            <td>${U.escapeHtml(r.fakultas)}</td>
            <td>${U.escapeHtml(r.prodi)}</td>
            <td>${U.escapeHtml(r.judul)}</td>
            <td>${U.escapeHtml(r.pustakawanPemeriksa || "-")}</td>
            <td align="center">${accKabiroStr}</td>
            <td align="center">${
              r.similarity !== null
                ? `${r.similarity}% / AI ${r.aiScore ?? 0}%`
                : "-"
            }</td>
            <td align="center">${U.escapeHtml(statusStr)}</td>
            <td align="center">${U.formatTimeHM(r.startedAt || r.submittedAt)}</td>
            <td align="center">${U.formatTimeHM(r.completedAt)}</td>
            <td align="center">${U.formatDurationLabel(durMin)}</td>
            <td align="center">${U.escapeHtml(slaObj.label)}</td>
          </tr>`;
        })
        .join("");
    };

    const mP = metrics.proposal;
    const mS = metrics.skripsi;
    const mT = metrics.tesis;
    const totalAllNaskah = mP.total + mS.total + mT.total;
    const totalAllRevise = mS.revise + mT.revise;
    const totalMeasured = mP.measuredSla + mS.measuredSla + mT.measuredSla;
    const totalMet = mP.metSlaCount + mS.metSlaCount + mT.metSlaCount;
    const totalNotMet = totalMeasured - totalMet;
    const overallSlaPct =
      totalMeasured > 0
        ? ((totalMet / totalMeasured) * 100).toFixed(2).replace(".", ",")
        : "100,00";

    const docHtml = `
      <html xmlns:o="urn:schemas-microsoft-com:office:office"
            xmlns:w="urn:schemas-microsoft-com:office:word"
            xmlns="http://www.w3.org/TR/REC-html40">
      <head>
        <meta charset="utf-8" />
        <title>Laporan SLA Layanan Cek Bebas Plagiasi BPPP USNI</title>
        <style>
          @page Section1 { size: 29.7cm 21.0cm; mso-page-orientation: landscape; margin: 1.5cm; }
          div.Section1 { page: Section1; }
          body { font-family: "Times New Roman", serif; font-size: 10.5pt; color: #000; }
          h3 { margin: 8px 0 4px; }
          table.data { width: 100%; border-collapse: collapse; margin: 6px 0 14px; font-size: 9pt; }
          table.data th, table.data td { border: 1px solid #000; padding: 5px 6px; vertical-align: top; }
          table.data th { background-color: #e2e8f0; font-weight: bold; text-align: center; }
          table.rekap { width: 65%; border-collapse: collapse; margin: 6px 0 14px; font-size: 9.5pt; }
          table.rekap th, table.rekap td { border: 1px solid #000; padding: 5px 8px; }
          table.rekap th { background-color: #e2e8f0; text-align: left; }
          p.eval { text-align: justify; line-height: 1.45; margin: 4px 0 10px; }
        </style>
      </head>
      <body>
        <div class="Section1">
          <div style="text-align:center; font-weight:bold; font-size:12pt; margin-bottom:10px;">
            LAPORAN LAYANAN CEK BEBAS PLAGIASI PROPOSAL, SKRIPSI, DAN TESIS<br/>
            BIRO PUSAT PENGETAHUAN DAN PERPUSTAKAAN (BPPP) USNI<br/>
            PERIODE: ${periodeText.toUpperCase()}
          </div>

          <table style="border:none; font-size:10pt; margin-bottom:10px;">
            <tr><td width="110">Nama</td><td width="15">:</td><td>Rizal Taufiqurrahman, S.IP.</td></tr>
            <tr><td>Jabatan</td><td>:</td><td>Staf Layanan Teknis</td></tr>
            <tr><td>Unit Kerja</td><td>:</td><td>Biro Pusat Pengetahuan dan Perpustakaan (BPPP) USNI</td></tr>
          </table>

          <h3>I.A. DAFTAR DETAIL MAHASISWA DAN WAKTU PEMERIKSAAN SIMILARITAS PROPOSAL SKRIPSI</h3>
          <table class="data">
            <thead><tr><th>No</th><th>Nama Mahasiswa</th><th>NIM</th><th>Fakultas</th><th>Program Studi</th><th>Judul Proposal</th><th>Pustakawan Pemeriksa</th><th>ACC Kabiro BPPP</th><th>Hasil (%)</th><th>Status</th><th>Mulai Penanganan</th><th>Selesai</th><th>Durasi</th><th>Status SLA (≤ 1 Hari Kerja)</th></tr></thead>
            <tbody>${renderDetailRows(lists.proposal)}</tbody>
          </table>

          <h3>I.B. DAFTAR DETAIL MAHASISWA DAN WAKTU PEMERIKSAAN SIMILARITAS SKRIPSI (S1)</h3>
          <table class="data">
            <thead><tr><th>No</th><th>Nama Mahasiswa</th><th>NIM</th><th>Fakultas</th><th>Program Studi</th><th>Judul Skripsi</th><th>Pustakawan Pemeriksa</th><th>ACC Kabiro BPPP</th><th>Hasil (%)</th><th>Status</th><th>Mulai Penanganan</th><th>Selesai</th><th>Durasi</th><th>Status SLA (≤ 1 Hari Kerja)</th></tr></thead>
            <tbody>${renderDetailRows(lists.skripsi)}</tbody>
          </table>

          <h3>I.C. DAFTAR DETAIL MAHASISWA DAN WAKTU PEMERIKSAAN SIMILARITAS TESIS PROGRAM MAGISTER (S2)</h3>
          <table class="data">
            <thead><tr><th>No</th><th>Nama Mahasiswa</th><th>NIM</th><th>Fakultas</th><th>Program Studi</th><th>Judul Tesis</th><th>Pustakawan Pemeriksa</th><th>ACC Kabiro BPPP</th><th>Hasil (%)</th><th>Status</th><th>Mulai Penanganan</th><th>Selesai</th><th>Durasi</th><th>Status SLA (≤ 1 Hari Kerja)</th></tr></thead>
            <tbody>${renderDetailRows(lists.tesis)}</tbody>
          </table>

          <h3>II.A. REKAPITULASI CAPAIAN PROPOSAL SKRIPSI (OTOMATIS LULUS)</h3>
          <table class="rekap">
            <tr><th>Indikator</th><th>Hasil</th></tr>
            <tr><td>Total naskah masuk</td><td>${mP.total} naskah</td></tr>
            <tr><td>Naskah disetujui / lolos uji (acuan penulisan)</td><td>${mP.passed} naskah</td></tr>
            <tr><td>Naskah perlu revisi / melebihi batas</td><td>0 naskah</td></tr>
            <tr><td>Rata-rata tingkat similaritas</td><td>${mP.avgSim}%</td></tr>
            <tr><td>Kasus terukur untuk SLA</td><td>${mP.measuredSla} layanan</td></tr>
            <tr><td>Memenuhi SLA maksimal 1 hari kerja</td><td>${mP.metSlaCount} layanan</td></tr>
            <tr><td>Tidak memenuhi SLA</td><td>${mP.notMetSlaCount} layanan</td></tr>
            <tr><td><strong>Capaian pemenuhan SLA</strong></td><td><strong>${mP.slaPercent}%</strong></td></tr>
          </table>

          <h3>II.B. REKAPITULASI CAPAIAN SKRIPSI PROGRAM SARJANA (S1 — MAKSIMAL 30%)</h3>
          <table class="rekap">
            <tr><th>Indikator</th><th>Hasil</th></tr>
            <tr><td>Total naskah masuk</td><td>${mS.total} naskah</td></tr>
            <tr><td>Naskah disetujui / lolos uji (≤ 30%)</td><td>${mS.passed} naskah</td></tr>
            <tr><td>Naskah perlu revisi / melebihi batas (&gt; 30%)</td><td>${mS.revise} naskah</td></tr>
            <tr><td>Rata-rata tingkat similaritas</td><td>${mS.avgSim}%</td></tr>
            <tr><td>Kasus terukur untuk SLA</td><td>${mS.measuredSla} layanan</td></tr>
            <tr><td>Memenuhi SLA maksimal 1 hari kerja</td><td>${mS.metSlaCount} layanan</td></tr>
            <tr><td>Tidak memenuhi SLA</td><td>${mS.notMetSlaCount} layanan</td></tr>
            <tr><td><strong>Capaian pemenuhan SLA</strong></td><td><strong>${mS.slaPercent}%</strong></td></tr>
          </table>

          <h3>II.C. REKAPITULASI CAPAIAN TESIS PROGRAM MAGISTER (S2 — MAKSIMAL 20%)</h3>
          <table class="rekap">
            <tr><th>Indikator</th><th>Hasil</th></tr>
            <tr><td>Total naskah masuk</td><td>${mT.total} naskah</td></tr>
            <tr><td>Naskah disetujui / lolos uji (≤ 20%)</td><td>${mT.passed} naskah</td></tr>
            <tr><td>Naskah perlu revisi / melebihi batas (&gt; 20%)</td><td>${mT.revise} naskah</td></tr>
            <tr><td>Rata-rata tingkat similaritas</td><td>${mT.avgSim}%</td></tr>
            <tr><td>Kasus terukur untuk SLA</td><td>${mT.measuredSla} layanan</td></tr>
            <tr><td>Memenuhi SLA maksimal 1 hari kerja</td><td>${mT.metSlaCount} layanan</td></tr>
            <tr><td>Tidak memenuhi SLA</td><td>${mT.notMetSlaCount} layanan</td></tr>
            <tr><td><strong>Capaian pemenuhan SLA</strong></td><td><strong>${mT.slaPercent}%</strong></td></tr>
          </table>

          <h3>III. EVALUASI DAN TINDAK LANJUT</h3>
          <p><strong>A. Evaluasi Capaian Layanan</strong></p>
          <p class="eval">
            Berdasarkan data pelaporan periode ${periodeText}, total naskah yang masuk baik untuk Proposal Skripsi, Skripsi (S1), maupun Tesis (S2) adalah sebanyak ${totalAllNaskah} naskah. Dari ${totalMeasured} layanan yang telah selesai diperiksa, sebanyak ${totalMet} layanan diselesaikan sesuai batas waktu SLA maksimal 1 hari kerja, sehingga capaian pemenuhan SLA pada periode ini mencapai ${overallSlaPct}%. Dari aspek hasil uji similaritas dan indikasi AI berdasarkan SK Rektor No. 044/SK/R-USNI/VIII/2026, terdapat ${totalAllRevise} naskah yang memerlukan revisi dan pengiriman ulang.
          </p>

          <p><strong>B. Kendala yang Ditemukan</strong></p>
          <p class="eval">
            ${
              totalNotMet > 0
                ? `Terdapat ${totalNotMet} permohonan yang memerlukan waktu penanganan lebih dari 1 hari kerja akibat penyesuaian jadwal verifikasi naskah yang masuk pada jam akhir layanan.`
                : `Pada periode pelaporan ini, tidak ditemukan kendala teknis maupun keterlambatan layanan. Tidak ada permohonan layanan yang melebihi batas waktu Service Level Agreement (SLA) 1 hari kerja.`
            }
          </p>

          <p><strong>C. Rencana Tindak Lanjut</strong></p>
          <ol style="margin-top:4px; margin-bottom:10px; line-height:1.45;">
            <li>Tetap konsisten mencatat waktu mulai dan selesai setiap pemeriksaan pada register layanan apabila terdapat permohonan masuk.</li>
            <li>Menyiapkan sistem dan memeriksa kelengkapan format berkas Word (.doc/.docx) mahasiswa secara cermat sebelum proses uji similaritas dimulai.</li>
            <li>Memastikan kesiapan aplikasi Turnitin dan alur layanan teknis guna mempertahankan capaian SLA 100% pada periode berikutnya.</li>
            <li>Mengevaluasi dan memantau antrean layanan secara berkala bersama penanggung jawab layanan dan seluruh pustakawan pemeriksa.</li>
          </ol>

          <p><strong>D. Kesimpulan</strong></p>
          <p class="eval">
            Pelaporan pada periode ${periodeText} menunjukkan pemenuhan SLA pemeriksaan similaritas mencapai ${overallSlaPct}%. Seluruh proses penanganan berjalan tertib sesuai standar operasional BPPP USNI dan ketentuan SK Rektor Nomor 044/SK/R-USNI/VIII/2026. Fokus utama untuk periode mendatang adalah mempertahankan kualitas serta responsivitas layanan teknis.
          </p>

          <br/>
          <table style="width:100%; border:none; font-size:10pt; margin-top:14px;">
            <tr>
              <td width="50%"></td>
              <td width="50%" align="center">Jakarta, ${periodeText}</td>
            </tr>
            <tr>
              <td align="center" style="padding-top:6px;">
                <strong>Dibuat dan diajukan oleh</strong><br/>
                <strong>Staf Layanan Teknis Perpustakaan</strong><br/><br/><br/><br/>
                <strong><u>Rizal Taufiqurrahman, S.IP.</u></strong>
              </td>
              <td align="center" style="padding-top:6px;">
                <strong>Diperiksa dan disetujui oleh</strong><br/>
                <strong>Kasubag Layanan Perpustakaan dan Teknis</strong><br/><br/><br/><br/>
                <strong><u>Nilam Cahya, S.I P.</u></strong>
              </td>
            </tr>
            <tr>
              <td colspan="2" align="center" style="padding-top:26px;">
                <strong>Diketahui oleh</strong><br/>
                <strong>Kepala Biro Pusat Pengetahuan dan Perpustakaan</strong><br/><br/><br/><br/>
                <strong><u>Febri Nurul Huda, S.IP., MM.</u></strong>
              </td>
            </tr>
          </table>
        </div>
      </body>
      </html>
    `;

    triggerBlobDownload(
      docHtml,
      "application/msword",
      `Laporan_SLA_BPPP_USNI_${reportMode === "daily" ? reportDate : "Semua"}.doc`
    );
  }

  return {
    downloadWordFile,
    downloadAccFile,
    downloadTurnitinPdf,
    downloadSuratBebasPlagiasi,
    downloadExcelCategory,
    downloadOfficialSlaDoc,
  };
})();
