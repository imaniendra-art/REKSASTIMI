"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { QRCodeSVG } from "qrcode.react";
import { DocumentPreviewBar } from "@/components/document/DocumentPreviewBar";
import { getPredikat } from "@/lib/grading";

type TranskripItem = {
  kode?: string;
  matkulName: string;
  sks?: number;
  finalScore: number;
  finalGrade: string;
};

type SertifikatData = {
  certificateNumber: string;
  verifyToken?: string;
  issuedAt: string;
  periodLabel?: string;
  totalSks?: number;
  averageScore?: number;
  predikat?: string;
  student: {
    fullName: string;
    registrationNumber?: string;
    nim?: string;
  };
  klaster: {
    namaKlaster: string;
  };
  transkrip: TranskripItem[];
};

export function SertifikatClient({ klasterId }: { klasterId: string }) {
  const router = useRouter();
  const [data, setData] = useState<SertifikatData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch(`/api/mahasiswa/asesmen/${klasterId}/sertifikat`)
      .then((res) => {
        if (!res.ok) throw new Error("Gagal mengambil data sertifikat.");
        return res.json();
      })
      .then((json) => {
        setData(json.data);
        setLoading(false);
      })
      .catch((err) => {
        setError(err.message);
        setLoading(false);
      });
  }, [klasterId]);

  if (loading) {
    return (
      <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "#0f172a", color: "#e2e8f0", fontFamily: "Inter, sans-serif" }}>
        Menyiapkan sertifikat Anda...
      </div>
    );
  }

  if (error || !data) {
    return (
      <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", background: "#f5f7fb", color: "#0b1f3a", fontFamily: "Inter, sans-serif", padding: 24, textAlign: "center" }}>
        <h3 style={{ fontSize: 18, fontWeight: 700, marginBottom: 8 }}>Sertifikat Belum Tersedia</h3>
        <p style={{ fontSize: 14, color: "#3b5578", marginBottom: 18 }}>{error || "Data tidak ditemukan."}</p>
        <button
          onClick={() => router.push(`/dashboard/mahasiswa/asesmen/${klasterId}`)}
          style={{ padding: "10px 20px", borderRadius: 10, border: "none", background: "#0066cc", color: "#fff", fontWeight: 700, cursor: "pointer" }}
        >
          Kembali ke Materi
        </button>
      </div>
    );
  }

  const { student, klaster, certificateNumber, verifyToken, issuedAt, transkrip } = data;
  const regNumber = student.registrationNumber || student.nim || "-";
  const formattedDate = new Date(issuedAt).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  const averageScore =
    typeof data.averageScore === "number"
      ? data.averageScore
      : transkrip.length > 0
        ? Math.round((transkrip.reduce((sum, t) => sum + (t.finalScore || 0), 0) / transkrip.length) * 10) / 10
        : 0;

  const totalSks =
    typeof data.totalSks === "number"
      ? data.totalSks
      : transkrip.reduce((sum, t) => sum + (t.sks || 0), 0);

  const predikat = data.predikat || getPredikat(averageScore);
  const periodLabel = data.periodLabel || `${new Date(issuedAt).getFullYear()}/${new Date(issuedAt).getFullYear() + 1}`;
  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const qrPayload = `${origin}/verify/sertifikat/${encodeURIComponent(verifyToken || certificateNumber)}`;

  // Sesuaikan ukuran nama agar tidak turun menabrak metadata untuk nama panjang
  const nameLen = (student.fullName || "").length;
  const nameFontSize = nameLen > 36 ? 30 : nameLen > 28 ? 36 : nameLen > 20 ? 40 : 44;

  return (
    <>
      <style
        dangerouslySetInnerHTML={{
          __html: `
        @import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@600;700&family=Inter:wght@400;500;600;700;800&display=swap');

        .cert-canvas {
          background: #1e293b;
          min-height: 100vh;
          padding: 78px 20px 48px;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 32px;
          font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
        }

        .cert-sheet {
          width: 297mm;
          height: 210mm;
          background: #ffffff;
          position: relative;
          box-shadow: 0 24px 60px rgba(0, 0, 0, 0.42);
          overflow: hidden;
          box-sizing: border-box;
          color: #0b1f3a;
        }

        /* Aksen geometris eksekutif kiri atas & kanan bawah */
        .accent-stripe-top {
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          height: 5mm;
          background: linear-gradient(90deg, #062b66 0%, #062b66 66%, #0066cc 66%, #0066cc 88%, #c59b27 88%, #c59b27 100%);
        }
        .accent-stripe-bottom {
          position: absolute;
          bottom: 0;
          left: 0;
          right: 0;
          height: 3.5mm;
          background: linear-gradient(90deg, #c59b27 0%, #c59b27 14%, #0066cc 14%, #0066cc 36%, #062b66 36%, #062b66 100%);
        }

        .cert-frame-outer {
          position: absolute;
          top: 10mm;
          left: 10mm;
          right: 10mm;
          bottom: 9mm;
          border: 1.5px solid #062b66;
          pointer-events: none;
        }
        .cert-frame-inner {
          position: absolute;
          top: 11.8mm;
          left: 11.8mm;
          right: 11.8mm;
          bottom: 10.8mm;
          border: 0.75px solid #c59b27;
          pointer-events: none;
        }

        .cert-watermark {
          position: absolute;
          top: 52%;
          left: 50%;
          transform: translate(-50%, -50%);
          width: 112mm;
          height: 112mm;
          object-fit: contain;
          opacity: 0.045;
          pointer-events: none;
          user-select: none;
        }

        /* Halaman 1: Layout Flex presisi agar tidak pernah kepotong */
        .page1-content {
          position: relative;
          z-index: 2;
          height: 100%;
          padding: 18mm 22mm 16mm;
          box-sizing: border-box;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
        }

        .p1-header {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 18px;
        }
        .p1-partner {
          display: flex;
          align-items: center;
          gap: 12px;
        }
        .p1-emblem {
          width: 52px;
          height: 52px;
          flex-shrink: 0;
        }
        .p1-logo {
          width: 54px;
          height: 54px;
          object-fit: contain;
          flex-shrink: 0;
        }
        .p1-header-divider {
          width: 1px;
          height: 44px;
          background: linear-gradient(180deg, transparent, #c59b27, transparent);
          flex-shrink: 0;
        }
        .p1-inst {
          text-align: left;
        }
        .p1-inst-name {
          font-size: 13px;
          font-weight: 800;
          letter-spacing: 0.04em;
          color: #062b66;
          line-height: 1.25;
          margin: 0;
        }
        .p1-inst-sub {
          font-size: 9px;
          font-weight: 700;
          letter-spacing: 0.1em;
          text-transform: uppercase;
          color: #c59b27;
          margin-top: 3px;
        }

        .p1-body {
          text-align: center;
          margin-top: 2mm;
        }
        .p1-title {
          font-family: 'Cormorant Garamond', Georgia, serif;
          font-size: 46px;
          font-weight: 700;
          letter-spacing: 0.1em;
          color: #062b66;
          line-height: 1.05;
          margin: 0;
        }
        .p1-gold-rule {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 10px;
          margin: 8px auto 12px;
          width: 240px;
        }
        .p1-gold-line {
          flex: 1;
          height: 1.2px;
          background: linear-gradient(90deg, transparent, #c59b27, transparent);
        }
        .p1-gold-diamond {
          width: 7px;
          height: 7px;
          background: #c59b27;
          transform: rotate(45deg);
        }

        .p1-number-pill {
          display: inline-block;
          padding: 4px 16px;
          border-radius: 999px;
          background: #eaf1fb;
          border: 1px solid #c4d7f2;
          color: #062b66;
          font-size: 10.5px;
          font-weight: 700;
          letter-spacing: 0.08em;
          margin-bottom: 14px;
        }

        .p1-given {
          font-size: 12px;
          font-weight: 500;
          color: #475569;
          letter-spacing: 0.06em;
          text-transform: uppercase;
          margin-bottom: 6px;
        }

        .p1-name {
          font-family: 'Cormorant Garamond', Georgia, serif;
          font-weight: 700;
          color: #062b66;
          line-height: 1.12;
          margin: 0 auto 10px;
          padding: 0 18px 8px;
          border-bottom: 1.8px solid #c59b27;
          display: inline-block;
          min-width: 145mm;
          max-width: 225mm;
        }

        .p1-desc {
          font-size: 12px;
          line-height: 1.65;
          color: #334155;
          max-width: 195mm;
          margin: 0 auto 14px;
        }

        .p1-meta-bar {
          display: grid;
          grid-template-columns: 1.35fr 0.85fr 0.9fr 0.9fr;
          width: 100%;
          max-width: 228mm;
          margin: 0 auto;
          background: #f5f7fb;
          border: 1px solid #dce7f7;
          border-top: 2.5px solid #062b66;
          border-radius: 6px;
          overflow: hidden;
        }
        .p1-meta-cell {
          padding: 10px 12px;
          text-align: center;
          border-right: 1px solid #dce7f7;
        }
        .p1-meta-cell:last-child {
          border-right: none;
        }
        .p1-meta-label {
          font-size: 8.5px;
          font-weight: 700;
          letter-spacing: 0.1em;
          text-transform: uppercase;
          color: #64748b;
          margin-bottom: 4px;
        }
        .p1-meta-value {
          font-size: 12.5px;
          font-weight: 700;
          color: #062b66;
          line-height: 1.25;
        }

        .p1-footer {
          display: flex;
          justify-content: space-between;
          align-items: flex-end;
          padding-top: 6px;
          border-top: 1px solid #e2e8f0;
          max-width: 228mm;
          width: 100%;
          margin: 0 auto;
        }
        .p1-issue-info {
          text-align: left;
          max-width: 145mm;
        }
        .p1-issue-date {
          font-size: 11px;
          font-weight: 600;
          color: #334155;
          margin-bottom: 4px;
        }
        .p1-issue-title {
          font-size: 12px;
          font-weight: 800;
          color: #062b66;
          margin-bottom: 2px;
        }
        .p1-issue-note {
          font-size: 9.5px;
          color: #64748b;
          line-height: 1.45;
        }
        .p1-qr-box {
          display: flex;
          align-items: center;
          gap: 12px;
          background: #ffffff;
          border: 1.5px solid #062b66;
          border-radius: 8px;
          padding: 7px 12px 7px 7px;
        }
        .p1-qr-frame {
          padding: 3px;
          background: #ffffff;
          display: flex;
          line-height: 0;
        }
        .p1-qr-meta {
          text-align: left;
        }
        .p1-qr-heading {
          font-size: 9px;
          font-weight: 800;
          letter-spacing: 0.1em;
          text-transform: uppercase;
          color: #062b66;
          margin-bottom: 3px;
        }
        .p1-qr-sub {
          font-size: 8.5px;
          color: #475569;
          line-height: 1.35;
          max-width: 112px;
        }

        /* Halaman 2: Lampiran Daftar Nilai */
        .page2-content {
          position: relative;
          z-index: 2;
          height: 100%;
          padding: 17mm 20mm 14mm;
          box-sizing: border-box;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
        }
        .p2-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding-bottom: 10px;
          border-bottom: 1.5px solid #062b66;
        }
        .p2-header-left {
          display: flex;
          align-items: center;
          gap: 12px;
        }
        .p2-logo {
          width: 44px;
          height: 44px;
          object-fit: contain;
        }
        .p2-inst-name {
          font-size: 13px;
          font-weight: 800;
          color: #062b66;
          letter-spacing: 0.04em;
        }
        .p2-inst-sub {
          font-size: 9.5px;
          font-weight: 600;
          color: #c59b27;
          letter-spacing: 0.08em;
          text-transform: uppercase;
          margin-top: 2px;
        }
        .p2-header-right {
          text-align: right;
        }
        .p2-doc-tag {
          font-size: 8.5px;
          font-weight: 700;
          color: #64748b;
          text-transform: uppercase;
          letter-spacing: 0.1em;
        }
        .p2-doc-num {
          font-size: 11px;
          font-weight: 800;
          color: #062b66;
          font-family: 'Inter', monospace;
          margin-top: 2px;
        }

        .p2-title-wrap {
          text-align: center;
          margin: 12px 0 10px;
        }
        .p2-title {
          font-family: 'Cormorant Garamond', Georgia, serif;
          font-size: 26px;
          font-weight: 700;
          letter-spacing: 0.08em;
          color: #062b66;
          margin: 0;
        }
        .p2-subtitle {
          font-size: 10px;
          color: #64748b;
          margin-top: 2px;
        }

        .p2-info-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 6px 28px;
          background: #f5f7fb;
          border: 1px solid #dce7f7;
          border-left: 3.5px solid #0066cc;
          border-radius: 6px;
          padding: 10px 16px;
          margin-bottom: 12px;
          font-size: 11px;
        }
        .p2-info-row {
          display: grid;
          grid-template-columns: 118px 10px 1fr;
          align-items: baseline;
        }
        .p2-info-label {
          color: #475569;
          font-weight: 500;
        }
        .p2-info-value {
          color: #0b1f3a;
          font-weight: 700;
        }

        .p2-table {
          width: 100%;
          border-collapse: collapse;
          font-size: 11px;
        }
        .p2-table th {
          background: #062b66;
          color: #ffffff;
          padding: 8px 10px;
          font-weight: 700;
          font-size: 10px;
          letter-spacing: 0.06em;
          text-transform: uppercase;
          border: 1px solid #062b66;
        }
        .p2-table td {
          padding: 7.5px 10px;
          border: 1px solid #cbd5e1;
          color: #0b1f3a;
          font-variant-numeric: tabular-nums;
        }
        .p2-table tbody tr:nth-child(even) td {
          background: #f8fafc;
        }
        .p2-table tfoot td {
          background: #eaf1fb;
          border: 1px solid #94a3b8;
          font-weight: 800;
          color: #062b66;
          padding: 8px 10px;
        }

        /* 2 Blok Tanda Tangan Resmi (Halaman Belakang) */
        .p2-signatures {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 36mm;
          margin-top: 12px;
          padding: 0 8mm;
        }
        .p2-sig-col {
          text-align: center;
          font-size: 10.5px;
          color: #0b1f3a;
        }
        .p2-sig-lead {
          font-size: 10px;
          color: #475569;
          margin-bottom: 3px;
        }
        .p2-sig-role {
          font-size: 11px;
          font-weight: 800;
          color: #062b66;
          line-height: 1.3;
        }
        .p2-sig-org {
          font-size: 10.5px;
          font-weight: 600;
          color: #334155;
        }
        .p2-sig-space {
          height: 22mm;
        }
        .p2-sig-line {
          width: 68mm;
          margin: 0 auto;
          border-top: 1.2px solid #062b66;
          padding-top: 4px;
          font-size: 9px;
          color: #64748b;
          letter-spacing: 0.04em;
        }

        .p2-bottom-meta {
          display: flex;
          justify-content: space-between;
          align-items: center;
          border-top: 1px solid #e2e8f0;
          padding-top: 6px;
          margin-top: 6px;
          font-size: 8.5px;
          color: #64748b;
        }
        .p2-mini-qr {
          display: flex;
          align-items: center;
          gap: 8px;
        }

        @media print {
          @page {
            size: A4 landscape;
            margin: 0;
          }
          body {
            background: #ffffff !important;
            margin: 0;
            padding: 0;
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }
          .no-print {
            display: none !important;
          }
          .cert-canvas {
            background: transparent !important;
            padding: 0 !important;
            gap: 0 !important;
          }
          .cert-sheet {
            box-shadow: none !important;
            margin: 0 !important;
            page-break-after: always;
            page-break-inside: avoid;
          }
          .cert-sheet:last-child {
            page-break-after: auto;
          }
        }
      `,
        }}
      />

      <DocumentPreviewBar
        title="Sertifikat Kompetensi RPL"
        code="LMS"
        studentName={student.fullName}
        registrationNumber={regNumber}
        backHref={`/dashboard/mahasiswa/asesmen/${klasterId}`}
      />

      <div className="cert-canvas">
        {/* HALAMAN 1 (DEPAN): SERTIFIKAT + QR VERIFIKASI */}
        <section className="cert-sheet">
          <div className="accent-stripe-top" />
          <div className="accent-stripe-bottom" />
          <div className="cert-frame-outer" />
          <div className="cert-frame-inner" />
          <img src="/logo_stimi.png" alt="" className="cert-watermark" />

          <div className="page1-content">
            <header className="p1-header">
              <div className="p1-partner">
                <svg className="p1-emblem" viewBox="0 0 64 64" fill="none" aria-label="Logo PT. Sinergi Manajemen & Teknologi Digital">
                  <rect x="2" y="2" width="60" height="60" rx="12" fill="#062b66" stroke="#c59b27" strokeWidth="2.5" />
                  <path d="M16 42L26 22L36 36L42 26L48 42H16Z" fill="#0066cc" fillOpacity="0.35" stroke="#c59b27" strokeWidth="2" strokeLinejoin="round" />
                  <circle cx="48" cy="18" r="4" fill="#c59b27" />
                  <text x="32" y="53" textAnchor="middle" fill="#ffffff" fontSize="9.5" fontWeight="800" fontFamily="Inter, sans-serif" letterSpacing="1.2">SMTD</text>
                </svg>
                <div className="p1-inst">
                  <h1 className="p1-inst-name">
                    PT. SINERGI MANAJEMEN &amp; TEKNOLOGI DIGITAL
                  </h1>
                  <div className="p1-inst-sub">
                    Lembaga Pelatihan &amp; Uji Kompetensi (Penyelenggara)
                  </div>
                </div>
              </div>

              <div className="p1-header-divider" />

              <div className="p1-partner">
                <img src="/logo_stimi.png" alt="Logo STIMI YAPMI Makassar" className="p1-logo" />
                <div className="p1-inst">
                  <div className="p1-inst-name">STIMI YAPMI MAKASSAR</div>
                  <div className="p1-inst-sub">
                    Mitra Akademik · REKSA RPL
                  </div>
                </div>
              </div>
            </header>

            <main className="p1-body">
              <h2 className="p1-title">SERTIFIKAT KOMPETENSI</h2>
              <div className="p1-gold-rule">
                <div className="p1-gold-line" />
                <div className="p1-gold-diamond" />
                <div className="p1-gold-line" />
              </div>

              <div className="p1-number-pill">NO. {certificateNumber}</div>

              <div className="p1-given">Diberikan kepada</div>
              <div>
                <div className="p1-name" style={{ fontSize: nameFontSize }}>
                  {student.fullName}
                </div>
              </div>

              <p className="p1-desc">
                Telah menyelesaikan seluruh materi pembelajaran dan dinyatakan <strong>lulus</strong> dalam uji kompetensi
                klaster <strong>{klaster.namaKlaster}</strong> yang diselenggarakan oleh{" "}
                <strong>PT. Sinergi Manajemen &amp; Teknologi Digital</strong> bekerja sama dengan{" "}
                <strong>TIM REKSA RPL STIMI YAPMI Makassar</strong>.
                <br />
                Daftar nilai terperinci tercantum pada halaman lampiran yang menjadi bagian tidak terpisahkan dari sertifikat ini.
              </p>

              <div className="p1-meta-bar">
                <div className="p1-meta-cell">
                  <div className="p1-meta-label">Klaster Kompetensi</div>
                  <div className="p1-meta-value">{klaster.namaKlaster}</div>
                </div>
                <div className="p1-meta-cell">
                  <div className="p1-meta-label">Predikat</div>
                  <div className="p1-meta-value">{predikat}</div>
                </div>
                <div className="p1-meta-cell">
                  <div className="p1-meta-label">Periode</div>
                  <div className="p1-meta-value">{periodLabel}</div>
                </div>
                <div className="p1-meta-cell">
                  <div className="p1-meta-label">Tanggal Terbit</div>
                  <div className="p1-meta-value">{formattedDate}</div>
                </div>
              </div>
            </main>

            <footer className="p1-footer">
              <div className="p1-issue-info">
                <div className="p1-issue-date">Makassar, {formattedDate}</div>
                <div className="p1-issue-title">
                  PT. Sinergi Manajemen &amp; Teknologi Digital · Mitra STIMI YAPMI Makassar
                </div>
                <div className="p1-issue-note">
                  Diterbitkan secara elektronik atas kerja sama resmi penyelenggara uji kompetensi dan
                  TIM REKSA RPL STIMI YAPMI Makassar. Keabsahan dokumen diverifikasi melalui kode QR; pengesahan tanda tangan tercantum pada halaman lampiran.
                </div>
              </div>

              <div className="p1-qr-box">
                <div className="p1-qr-frame">
                  <QRCodeSVG value={qrPayload} size={84} level="M" />
                </div>
                <div className="p1-qr-meta">
                  <div className="p1-qr-heading">Verifikasi Elektronik</div>
                  <div className="p1-qr-sub">
                    Pindai kode QR untuk memeriksa keaslian sertifikat pada portal resmi REKSA STIMI.
                  </div>
                </div>
              </div>
            </footer>
          </div>
        </section>

        {/* HALAMAN 2 (BELAKANG): LAMPIRAN DAFTAR NILAI + 2 TANDA TANGAN */}
        <section className="cert-sheet">
          <div className="accent-stripe-top" />
          <div className="accent-stripe-bottom" />
          <div className="cert-frame-outer" />
          <div className="cert-frame-inner" />
          <img src="/logo_stimi.png" alt="" className="cert-watermark" />

          <div className="page2-content">
            <div>
              <header className="p2-header">
                <div className="p2-header-left">
                  <svg width="42" height="42" viewBox="0 0 64 64" fill="none" aria-label="Logo SMTD">
                    <rect x="2" y="2" width="60" height="60" rx="12" fill="#062b66" stroke="#c59b27" strokeWidth="2.5" />
                    <path d="M16 42L26 22L36 36L42 26L48 42H16Z" fill="#0066cc" fillOpacity="0.35" stroke="#c59b27" strokeWidth="2" strokeLinejoin="round" />
                    <circle cx="48" cy="18" r="4" fill="#c59b27" />
                    <text x="32" y="53" textAnchor="middle" fill="#ffffff" fontSize="9.5" fontWeight="800" fontFamily="Inter, sans-serif" letterSpacing="1.2">SMTD</text>
                  </svg>
                  <img src="/logo_stimi.png" alt="Logo STIMI YAPMI Makassar" className="p2-logo" />
                  <div>
                    <div className="p2-inst-name">
                      PT. SINERGI MANAJEMEN &amp; TEKNOLOGI DIGITAL
                    </div>
                    <div className="p2-inst-sub">
                      Bekerja Sama Dengan TIM REKSA RPL · STIMI YAPMI Makassar
                    </div>
                  </div>
                </div>
                <div className="p2-header-right">
                  <div className="p2-doc-tag">Nomor Sertifikat</div>
                  <div className="p2-doc-num">{certificateNumber}</div>
                </div>
              </header>

              <div className="p2-title-wrap">
                <h2 className="p2-title">LAMPIRAN DAFTAR NILAI UJI KOMPETENSI</h2>
                <div className="p2-subtitle">Bagian yang tidak terpisahkan dari Sertifikat Kompetensi</div>
              </div>

              <div className="p2-info-grid">
                <div className="p2-info-row">
                  <span className="p2-info-label">Nama Peserta</span>
                  <span>:</span>
                  <span className="p2-info-value">{student.fullName}</span>
                </div>
                <div className="p2-info-row">
                  <span className="p2-info-label">Klaster Kompetensi</span>
                  <span>:</span>
                  <span className="p2-info-value">{klaster.namaKlaster}</span>
                </div>
                <div className="p2-info-row">
                  <span className="p2-info-label">No. Registrasi</span>
                  <span>:</span>
                  <span className="p2-info-value">{regNumber}</span>
                </div>
                <div className="p2-info-row">
                  <span className="p2-info-label">Periode Akademik</span>
                  <span>:</span>
                  <span className="p2-info-value">{periodLabel}</span>
                </div>
              </div>

              <table className="p2-table">
                <thead>
                  <tr>
                    <th style={{ width: "6%", textAlign: "center" }}>No</th>
                    <th style={{ width: "14%", textAlign: "center" }}>Kode MK</th>
                    <th style={{ textAlign: "left" }}>Mata Kuliah</th>
                    <th style={{ width: "9%", textAlign: "center" }}>SKS</th>
                    <th style={{ width: "14%", textAlign: "center" }}>Nilai Angka</th>
                    <th style={{ width: "14%", textAlign: "center" }}>Nilai Huruf</th>
                  </tr>
                </thead>
                <tbody>
                  {transkrip.map((t, idx) => (
                    <tr key={`${t.kode || "mk"}-${idx}`}>
                      <td style={{ textAlign: "center" }}>{idx + 1}</td>
                      <td style={{ textAlign: "center", fontWeight: 600 }}>{t.kode || "-"}</td>
                      <td>{t.matkulName}</td>
                      <td style={{ textAlign: "center" }}>{t.sks || "-"}</td>
                      <td style={{ textAlign: "center", fontWeight: 700 }}>{t.finalScore}</td>
                      <td style={{ textAlign: "center", fontWeight: 700, color: "#062b66" }}>{t.finalGrade}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr>
                    <td colSpan={3} style={{ textAlign: "right", letterSpacing: "0.04em" }}>
                      RINGKASAN ({predikat.toUpperCase()})
                    </td>
                    <td style={{ textAlign: "center" }}>{totalSks > 0 ? totalSks : "-"}</td>
                    <td style={{ textAlign: "center" }}>{averageScore}</td>
                    <td style={{ textAlign: "center" }}>{predikat}</td>
                  </tr>
                </tfoot>
              </table>
            </div>

            <div>
              <div className="p2-signatures">
                <div className="p2-sig-col">
                  <div className="p2-sig-lead">Mengetahui,</div>
                  <div className="p2-sig-role">TIM REKSA RPL</div>
                  <div className="p2-sig-org">STIMI YAPMI Makassar</div>
                  <div className="p2-sig-space" />
                  <div className="p2-sig-line">Tanda Tangan &amp; Stempel</div>
                </div>

                <div className="p2-sig-col">
                  <div className="p2-sig-lead">Makassar, {formattedDate}</div>
                  <div className="p2-sig-role">Lembaga Pelatihan &amp; Uji Kompetensi</div>
                  <div className="p2-sig-org">PT. Sinergi Manajemen &amp; Teknologi Digital</div>
                  <div className="p2-sig-space" />
                  <div className="p2-sig-line">Tanda Tangan &amp; Stempel</div>
                </div>
              </div>

              <div className="p2-bottom-meta">
                <div>
                  Halaman 2 dari 2 · Terkait Sertifikat No. <strong>{certificateNumber}</strong>
                </div>
                <div className="p2-mini-qr">
                  <span>Verifikasi dokumen</span>
                  <QRCodeSVG value={qrPayload} size={38} level="M" />
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>
    </>
  );
}
