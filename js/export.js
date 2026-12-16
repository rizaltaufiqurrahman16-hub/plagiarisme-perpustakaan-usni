/**
 * Modul Ekspor Dokumen Resmi & Cetak Surat — BPPP USNI
 * - Cetak / Simpan PDF Surat Pernyataan Bebas Plagiarisme (Format A4 persis contoh resmi USNI)
 * - Unduh Naskah Word, Bukti ACC, & PDF Hasil Turnitin
 * - Unduh Rekap Excel (.xls) terpisah (Proposal, Skripsi S1, Tesis S2)
 * - Unduh Laporan Lengkap SLA Landscape (.doc) dengan kop & blok tanda tangan pejabat
 */
window.BPPP = window.BPPP || {};

window.BPPP.Export = (function () {
  function resolveAssetUrl(relativePath) {
    try {
      return new URL(relativePath, window.location.href).href;
    } catch {
      return relativePath;
    }
  }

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

  /**
   * Cetak / Simpan PDF Surat Pernyataan Bebas Plagiarisme
   * Format A4, kop resmi USNI + logo-usni.png, jenis font Calibri & Times New Roman,
   * judul karya bold-italic, blok tanda tangan kanan rata kiri, dan catatan simbol ❖
   * — disesuaikan persis seperti format resmi BPPP USNI (tinggal cetak / Save as PDF).
   */
  function printSuratBebasPlagiasi(item) {
    const isProposal = String(item.jenisKarya || "")
      .toLowerCase()
      .includes("proposal");
    if (isProposal || !item.hasilLulus) return;

    const U = window.BPPP.Utils;
    const logoUrl = resolveAssetUrl(window.BPPP.LOGOS.USNI);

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

    const kontakStr = [item.noHp, item.email].filter(Boolean).join(" / ");

    const printHtml = `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <title>Surat Pernyataan Bebas Plagiarisme — ${U.escapeHtml(item.namaMahasiswa)} (${U.escapeHtml(item.nim)})</title>
  <style>
    @page {
      size: A4 portrait;
      margin: 0;
    }
    * {
      box-sizing: border-box;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    body {
      margin: 0;
      padding: 0;
      background: #e2e8f0;
      font-family: "Times New Roman", Times, serif;
      color: #000000;
    }
    .print-toolbar {
      position: sticky;
      top: 0;
      z-index: 20;
      background: #060957;
      color: #ffffff;
      padding: 12px 24px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      font-family: "Segoe UI", system-ui, sans-serif;
      box-shadow: 0 4px 16px rgba(0, 0, 0, 0.25);
    }
    .print-toolbar-title {
      font-size: 13px;
      font-weight: 700;
    }
    .print-toolbar-sub {
      font-size: 11px;
      color: #c7d2fe;
    }
    .toolbar-btns {
      display: flex;
      gap: 10px;
    }
    .tbtn {
      border: none;
      border-radius: 999px;
      padding: 9px 18px;
      font-size: 12.5px;
      font-weight: 800;
      cursor: pointer;
      font-family: inherit;
    }
    .tbtn-print {
      background: #fbbf24;
      color: #060957;
    }
    .tbtn-close {
      background: rgba(255, 255, 255, 0.16);
      color: #ffffff;
    }

    /* Halaman A4 Persis Contoh Resmi BPPP USNI */
    .a4-page {
      width: 210mm;
      min-height: 297mm;
      margin: 20px auto;
      background: #ffffff;
      box-shadow: 0 12px 36px rgba(15, 23, 42, 0.22);
      padding: 12mm 16mm 18mm 16mm;
      display: flex;
      flex-direction: column;
      position: relative;
    }

    /* Kop Surat */
    .kop-wrap {
      display: flex;
      align-items: center;
      gap: 10px;
      padding-bottom: 6px;
    }
    .kop-logo {
      width: 146px;
      height: auto;
      flex-shrink: 0;
      display: block;
    }
    .kop-text {
      flex: 1;
      text-align: center;
      color: #2b5b84;
      font-family: "Times New Roman", Times, serif;
      line-height: 1.24;
    }
    .kop-univ {
      font-size: 13.8pt;
      font-weight: 700;
      letter-spacing: 0.2px;
    }
    .kop-unit {
      font-size: 13.4pt;
      font-weight: 700;
      letter-spacing: 0.15px;
    }
    .kop-addr {
      font-size: 10.5pt;
      font-weight: 700;
      margin-top: 1px;
    }
    .kop-email-link {
      text-decoration: underline;
      color: #2b5b84;
    }
    .kop-rule {
      border: none;
      border-top: 2.6px solid #2b5b84;
      margin: 2px -16mm 0 -16mm;
    }

    /* Badan Surat */
    .letter-body {
      padding: 12px 8mm 0 8mm;
      flex: 1;
      display: flex;
      flex-direction: column;
    }
    .doc-title-block {
      text-align: center;
      font-family: Calibri, "Carlito", "Segoe UI", Arial, sans-serif;
      color: #000000;
      margin-top: 2px;
      margin-bottom: 28px;
    }
    .doc-title-main {
      font-size: 12pt;
      font-weight: 700;
      letter-spacing: 0.2px;
      margin: 0;
    }
    .doc-title-sub {
      font-size: 11.5pt;
      font-weight: 700;
      margin: 6px 0 0 0;
    }
    .intro-line {
      font-size: 11.5pt;
      margin: 0 0 18px 0;
    }
    table.biodata {
      width: 100%;
      border-collapse: collapse;
      margin: 0 0 26px 26px;
      font-size: 11.5pt;
      line-height: 1.32;
    }
    table.biodata td {
      padding: 1.5px 2px;
      vertical-align: top;
    }
    table.biodata td.lbl {
      width: 148px;
    }
    table.biodata td.sep {
      width: 18px;
      text-align: center;
    }
    .statement-p {
      font-size: 11.5pt;
      text-align: justify;
      line-height: 1.95;
      margin: 0 0 22px 0;
    }
    .judul-karya {
      font-weight: 700;
      font-style: italic;
    }
    .closing-p {
      font-size: 11.5pt;
      margin: 0;
    }

    /* Blok Tanda Tangan (Kanan, rata kiri seperti contoh PDF) */
    .signature-wrap {
      margin-top: 52px;
      margin-left: 59%;
      font-size: 11.5pt;
      line-height: 1.35;
      text-align: left;
    }
    .sig-space {
      height: 76px;
    }
    .sig-name {
      text-decoration: underline;
    }

    /* Catatan Footer */
    .note-footer {
      margin-top: auto;
      padding-top: 28px;
      padding-left: 36px;
      font-size: 11pt;
      display: flex;
      align-items: baseline;
      gap: 10px;
    }
    .note-symbol {
      font-size: 11.5pt;
    }

    @media print {
      body {
        background: #ffffff;
      }
      .print-toolbar {
        display: none !important;
      }
      .a4-page {
        margin: 0;
        box-shadow: none;
        width: 210mm;
        min-height: 297mm;
      }
    }
  </style>
</head>
<body>
  <div class="print-toolbar">
    <div>
      <div class="print-toolbar-title">Pratinjau Cetak — Surat Pernyataan Bebas Plagiarisme (A4)</div>
      <div class="print-toolbar-sub">Pilih "Save as PDF" atau printer langsung, pastikan Margins: None / Default &amp; Background graphics aktif.</div>
    </div>
    <div class="toolbar-btns">
      <button type="button" class="tbtn tbtn-print" onclick="window.print()">🖨️ Cetak / Simpan PDF</button>
      <button type="button" class="tbtn tbtn-close" onclick="window.close()">Tutup</button>
    </div>
  </div>

  <div class="a4-page">
    <div class="kop-wrap">
      <img src="${U.escapeHtml(logoUrl)}" alt="Logo USNI" class="kop-logo" />
      <div class="kop-text">
        <div class="kop-univ">UNIVERSITAS SATYA NEGARA INDONESIA</div>
        <div class="kop-unit">BIRO PUSAT PENGETAHUAN DAN PERPUSTAKAAN</div>
        <div class="kop-addr">Jalan Arteri Pondok Indah N0. 11, Jakarta Selatan, 12240</div>
        <div class="kop-addr">Telp. (021) 7398393 (Hunting), Fax. (021) 7200352, WA: 0819-3413-5086</div>
        <div class="kop-addr">email : <span class="kop-email-link">Perpustakaan@usni.ac.id</span> Website : http://www.usni.ac.id</div>
      </div>
    </div>
    <hr class="kop-rule" />

    <div class="letter-body">
      <div class="doc-title-block">
        <p class="doc-title-main">SURAT PERNYATAAN BEBAS PLAGIARISME</p>
        <p class="doc-title-sub">Biro Pusat Pengetahuan dan Perpustakaan Universitas Satya Negara Indonesia</p>
      </div>

      <p class="intro-line">Saya yang bertanda tangan di bawah ini menyatakan bahwa:</p>

      <table class="biodata">
        <tr><td class="lbl">Nama</td><td class="sep">:</td><td>${U.escapeHtml(item.namaMahasiswa)}</td></tr>
        <tr><td class="lbl">NIM</td><td class="sep">:</td><td>${U.escapeHtml(item.nim)}</td></tr>
        <tr><td class="lbl">Fakultas</td><td class="sep">:</td><td>${U.escapeHtml(item.fakultas)}</td></tr>
        <tr><td class="lbl">Prodi/Jurusan</td><td class="sep">:</td><td>${U.escapeHtml(item.prodi)}</td></tr>
        <tr><td class="lbl">No Tlp/Email</td><td class="sep">:</td><td>${U.escapeHtml(kontakStr)}</td></tr>
        <tr><td class="lbl">Hari/Tanggal</td><td class="sep">:</td><td>${U.escapeHtml(hariTanggalStr)}</td></tr>
      </table>

      <p class="statement-p">
        Dengan ini menyatakan bahwa judul artikel Skripsi/Tesis <span class="judul-karya">${U.escapeHtml(item.judul)}</span> benar bebas dari plagiat, dan apabila pernyataan ini terbukti tidak benar, maka saya bersedia menerima sanksi sesuai ketentuan yang berlaku.
      </p>

      <p class="closing-p">
        Demikian surat pernyataan ini saya buat untuk dipergunakan sebagaimana mestinya.
      </p>

      <div class="signature-wrap">
        <div>Tim Verifikasi</div>
        <div>Kepala Biro Pusat Pengetahuan</div>
        <div>dan Perpustakaan</div>
        <div class="sig-space"></div>
        <div class="sig-name">Febri Nurul Huda, S.IP, MM</div>
        <div>NIP. 05.U03.10.15.000147</div>
      </div>

      <div class="note-footer">
        <span class="note-symbol">&#10070;</span>
        <span>Note : Form ini untuk lampiran pengecekan syarat sidang skripsi/tesis</span>
      </div>
    </div>
  </div>
</body>
</html>`;

    const win = window.open("", "_blank");
    if (!win) {
      alert(
        "Pop-up diblokir oleh browser. Izinkan pop-up untuk mencetak Surat Pernyataan Bebas Plagiarisme."
      );
      return;
    }
    win.document.open();
    win.document.write(printHtml);
    win.document.close();
  }

  function downloadExcelCategory(categoryKey, lists, reportFilter) {
    const U = window.BPPP.Utils;
    const map = {
      PROPOSAL: { title: "PROPOSAL SKRIPSI / TESIS", rows: lists.proposal },
      SKRIPSI_S1: { title: "SKRIPSI PROGRAM SARJANA (S1)", rows: lists.skripsi },
      TESIS_S2: { title: "TESIS PROGRAM MAGISTER (S2)", rows: lists.tesis },
    };
    const target = map[categoryKey];
    if (!target) return;

    const periodeLabel = U.formatReportPeriodLabel(reportFilter);
    const fileSuffix = U.formatReportFileSuffix(reportFilter);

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
          <td>${U.escapeHtml(r.judul)}${r.revisionNo > 1 ? ` (Revisi ke-${r.revisionNo})` : ""}</td>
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
        <p>Biro Pusat Pengetahuan dan Perpustakaan (BPPP) USNI • Periode: ${U.escapeHtml(periodeLabel)}</p>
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
      `Rekap_${categoryKey}_${fileSuffix}.xls`
    );
  }

  function downloadOfficialSlaDoc(lists, metrics, reportFilter) {
    const U = window.BPPP.Utils;
    const periodeText = U.formatReportPeriodLabel(reportFilter);
    const fileSuffix = U.formatReportFileSuffix(reportFilter);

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
            <td>${U.escapeHtml(r.judul)}${r.revisionNo > 1 ? ` (Revisi ke-${r.revisionNo})` : ""}</td>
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
            PERIODE: ${U.escapeHtml(periodeText).toUpperCase()}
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
            Berdasarkan data pelaporan periode ${U.escapeHtml(periodeText)}, total naskah yang masuk baik untuk Proposal Skripsi, Skripsi (S1), maupun Tesis (S2) adalah sebanyak ${totalAllNaskah} naskah. Dari ${totalMeasured} layanan yang telah selesai diperiksa, sebanyak ${totalMet} layanan diselesaikan sesuai batas waktu SLA maksimal 1 hari kerja, sehingga capaian pemenuhan SLA pada periode ini mencapai ${overallSlaPct}%. Dari aspek hasil uji similaritas dan indikasi AI berdasarkan SK Rektor No. 044/SK/R-USNI/VIII/2026, terdapat ${totalAllRevise} naskah yang memerlukan revisi dan pengiriman ulang.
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
            Pelaporan pada periode ${U.escapeHtml(periodeText)} menunjukkan pemenuhan SLA pemeriksaan similaritas mencapai ${overallSlaPct}%. Seluruh proses penanganan berjalan tertib sesuai standar operasional BPPP USNI dan ketentuan SK Rektor Nomor 044/SK/R-USNI/VIII/2026. Fokus utama untuk periode mendatang adalah mempertahankan kualitas serta responsivitas layanan teknis.
          </p>

          <br/>
          <table style="width:100%; border:none; font-size:10pt; margin-top:14px;">
            <tr>
              <td width="50%"></td>
              <td width="50%" align="center">Jakarta, ${U.escapeHtml(periodeText)}</td>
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
      `Laporan_SLA_BPPP_USNI_${fileSuffix}.doc`
    );
  }

  return {
    downloadWordFile,
    downloadAccFile,
    downloadTurnitinPdf,
    printSuratBebasPlagiasi,
    downloadExcelCategory,
    downloadOfficialSlaDoc,
  };
})();
