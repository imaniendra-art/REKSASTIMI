"use client";

import { useEffect, useState, use } from "react";
import Link from "next/link";
import { useFeedback } from "@/components/dashboard/FeedbackProvider";
import { getGradeInfo } from "@/lib/grade-scale";

export default function MahasiswaBundlePrintPage({ params }: { params: Promise<{ mahasiswaId: string }> }) {
  const { mahasiswaId } = use(params);
  const { toast, confirm } = useFeedback();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [finalizing, setFinalizing] = useState(false);

  const fetchData = async () => {
    try {
      setLoading(true);
      const res = await fetch(`/api/admin/dokumen-rpl/${mahasiswaId}/bundle`);
      if (!res.ok) throw new Error("Gagal memuat data bundle.");
      const json = await res.json();
      setData(json.data);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [mahasiswaId]);

  const handleFinalize = async () => {
    const ok = await confirm({
      title: "Finalisasi & Kunci Bundle",
      message: "Tindakan ini akan mengunci dokumen bundle menjadi FINAL / ARSIP.",
      confirmLabel: "Finalisasi",
      tone: "warning",
    });
    if (!ok) return;
    try {
      setFinalizing(true);
      const res = await fetch(`/api/admin/dokumen-rpl/${mahasiswaId}/bundle`, { method: "POST" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message);
      toast.success("Bundle berhasil difinalisasi.");
      await fetchData();
    } catch (err: any) {
      toast.error("Gagal: " + err.message);
    } finally {
      setFinalizing(false);
    }
  };

  if (loading) return <div style={{ padding: 48, textAlign: "center" }}>Memuat Bundle Dokumen SIERRA...</div>;
  if (error) return <div style={{ padding: 48, textAlign: "center", color: "#dc2626" }}>{error}</div>;
  if (!data) return null;

  const { student, bundleDoc, finalResult, sanggahans = [], skDocs = [], f02Items = [], clusters = [], penilais = [], assessmentSummary } = data;
  const isFinal = bundleDoc?.status === "FINAL" || bundleDoc?.status === "ARSIP";
  const originUrl = typeof window !== "undefined" ? window.location.origin : "";
  const verifyLink = bundleDoc?.verifiedToken ? `${originUrl}/verify/dokumen/${bundleDoc.verifiedToken}` : null;
  const baPleno = skDocs.find((s: any) => s.skType === "BA_PLENO");
  const skHasil = skDocs.find((s: any) => s.skType === "SK_HASIL_RPL");
  const hasSanggahan = sanggahans.some((s: any) => s.decision === "AJUKAN_SANGGAHAN");
  const today = new Date().toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });

  const tocItems = [
    { no: 1, title: "Formulir F-01 — Petunjuk & Aplikasi Pemohon RPL", ok: Boolean(data.profile?.progress?.f01Approved) },
    { no: 2, title: "Formulir F-02 — Aplikasi Asesmen & Daftar Mata Kuliah", ok: f02Items.length > 0 },
    { no: 3, title: `Formulir F-03 — Evaluasi Diri & Hasil Penilaian VATM (${clusters.length} klaster)`, ok: clusters.length > 0 },
    { no: 4, title: "Formulir F-04 — Biodata Tim Penilai Akademisi", ok: penilais.some((p: any) => p.formCode === "F-04") },
    { no: 5, title: "Formulir F-05 — Biodata Tim Penilai Praktisi / Industri", ok: penilais.some((p: any) => p.formCode === "F-05") },
    { no: 6, title: "Formulir F-07 — Curriculum Vitae / Riwayat Hidup Pemohon", ok: true },
    { no: 7, title: "Daftar Nilai Asesmen RPL (Format Landscape — Cetak Terpisah)", ok: (assessmentSummary?.totalCourses || 0) > 0, href: `/admin/cetak-nilai-asesmen/${mahasiswaId}` },
    { no: 8, title: "Surat Pernyataan Hasil & Sanggahan", ok: finalResult?.mahasiswaDecisionStatus === "DITERIMA" },
    { no: 9, title: "Berita Acara (BA) Pleno RPL", ok: Boolean(baPleno) },
    { no: 10, title: "BA Asesmen Gabungan (Per Klaster)", ok: clusters.length > 0, href: `/admin/cetak-ba-asesmen/${mahasiswaId}` },
    { no: 11, title: "Lembar Nilai Transfer & Perolehan SKS (SIERRA)", ok: Boolean(finalResult), href: finalResult ? `/dashboard/admin/finalisasi-rpl/${finalResult._id}/lampiran-konversi` : undefined },
  ];

  return (
    <>
      <style dangerouslySetInnerHTML={{
        __html: `
          @page { size: A4 portrait; margin: 15mm; }
          .bundle-bar {
            position: sticky;
            top: 0;
            z-index: 40;
            display: flex;
            flex-wrap: wrap;
            gap: 8px;
            align-items: center;
            justify-content: center;
            padding: 12px 16px;
            margin-bottom: 20px;
            background: #062b66;
            color: #ffffff;
            border-bottom: 3px solid #c59b27;
            border-radius: 10px;
          }
          .b-btn {
            padding: 7px 14px;
            border-radius: 8px;
            font-size: 12px;
            font-weight: 700;
            border: 1px solid rgba(255,255,255,0.28);
            background: rgba(255,255,255,0.12);
            color: #ffffff;
            cursor: pointer;
            text-decoration: none;
            display: inline-flex;
            align-items: center;
            gap: 5px;
          }
          .b-btn-white { background: #ffffff; color: #062b66; border-color: #ffffff; }
          .b-btn-green { background: #059669; color: #ffffff; border-color: #059669; }
          .b-paper {
            background: #ffffff;
            color: #0b1f3a;
            width: 210mm;
            max-width: 100%;
            min-height: 270mm;
            margin: 0 auto 24px;
            padding: 16mm 18mm;
            box-sizing: border-box;
            box-shadow: 0 8px 28px rgba(6, 43, 102, 0.16);
            border-radius: 4px;
            position: relative;
            overflow: hidden;
            font-family: 'Inter', system-ui, -apple-system, sans-serif;
            font-size: 9.5pt;
            line-height: 1.5;
          }
          .page-break { page-break-before: always; }
          .cover-wrap {
            min-height: 235mm;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            text-align: center;
          }
          .cover-logo { width: 112px; height: auto; margin-bottom: 18px; }
          .cover-univ { font-size: 15pt; font-weight: 800; color: #062b66; letter-spacing: 0.04em; text-transform: uppercase; }
          .cover-prodi { font-size: 12.5pt; font-weight: 700; color: #1e3a5f; margin-bottom: 28px; }
          .cover-box { margin: 28px 0 42px; padding: 14px 28px; border-top: 3px solid #062b66; border-bottom: 3px solid #c59b27; }
          .cover-title { font-size: 16pt; font-weight: 900; color: #062b66; letter-spacing: 0.03em; text-transform: uppercase; }
          .cover-sub { font-size: 12pt; font-weight: 700; color: #475569; margin-top: 6px; letter-spacing: 0.08em; text-transform: uppercase; }
          .cover-id { margin-top: auto; margin-bottom: 40px; font-size: 11.5pt; }
          .cover-id td { padding: 5px 12px; text-align: left; }
          .kop-bar {
            display: flex;
            align-items: center;
            gap: 12px;
            padding-bottom: 10px;
            margin-bottom: 14px;
            border-bottom: 3px solid #062b66;
            box-shadow: 0 2.5px 0 #c59b27;
          }
          .kop-bar img { width: 50px; height: 50px; object-fit: contain; flex-shrink: 0; }
          .kop-center { flex: 1; text-align: center; }
          .kop-inst { font-size: 10.5pt; font-weight: 800; color: #062b66; }
          .kop-title { font-size: 12pt; font-weight: 900; color: #062b66; margin-top: 2px; }
          .sec-bar {
            background: linear-gradient(to right, #eaf1fb, #f5f7fb);
            color: #062b66;
            border-left: 5px solid #062b66;
            border-bottom: 2px solid #c59b27;
            padding: 7px 14px;
            font-size: 10pt;
            font-weight: 800;
            text-transform: uppercase;
            border-radius: 4px 8px 0 0;
            margin: 14px 0 10px;
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }
          .b-table { width: 100%; border-collapse: collapse; font-size: 8.3pt; }
          .b-table th, .b-table td { border: 1px solid #334155; padding: 5px 7px; vertical-align: middle; }
          .b-table th {
            background: #062b66 !important;
            color: #ffffff !important;
            font-size: 7.5pt;
            text-transform: uppercase;
            text-align: center;
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }
          .b-table tfoot td { background: #eaf1fb !important; font-weight: 800; border-top: 2px solid #062b66; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
          .watermark {
            position: absolute;
            top: 46%;
            left: 50%;
            transform: translate(-50%, -50%) rotate(-36deg);
            font-size: 56px;
            color: rgba(6, 43, 102, 0.08);
            white-space: nowrap;
            pointer-events: none;
            font-weight: 900;
            letter-spacing: 0.08em;
          }
          .c { text-align: center; }
          .b { font-weight: 700; }
          .b-footer {
            margin-top: 28px;
            padding-top: 8px;
            border-top: 1px solid #cbd5e1;
            display: flex;
            justify-content: space-between;
            font-size: 7.8pt;
            color: #64748b;
          }
          @media print {
            .bundle-bar { display: none !important; }
            .b-paper { margin: 0 !important; padding: 0 !important; box-shadow: none !important; width: auto !important; min-height: auto !important; border-radius: 0 !important; }
          }
        `,
      }} />

      <div className="bundle-bar no-print">
        <button type="button" onClick={() => window.print()} className="b-btn b-btn-white">
          Cetak Bundle (Portrait)
        </button>
        <Link href={`/admin/cetak-nilai-asesmen/${mahasiswaId}`} target="_blank" className="b-btn">
          Daftar Nilai Asesmen (Landscape) ↗
        </Link>
        <Link href={`/admin/cetak-ba-asesmen/${mahasiswaId}`} target="_blank" className="b-btn">
          BA Asesmen (Per Klaster) ↗
        </Link>
        {!isFinal && bundleDoc && (
          <button type="button" onClick={handleFinalize} disabled={finalizing} className="b-btn b-btn-green">
            {finalizing ? "Memproses..." : "Finalisasi & Kunci Bundle"}
          </button>
        )}
        <Link href={`/dashboard/admin/dokumen-rpl/${mahasiswaId}`} className="b-btn">
          ← Kembali
        </Link>
      </div>

      {/* 1. COVER BUNDLE */}
      <div className="b-paper">
        {!isFinal && <div className="watermark">DRAFT — BELUM FINAL</div>}
        <div className="cover-wrap">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo_stimi.png" alt="Logo STIMI YAPMI" className="cover-logo" />
          <div className="cover-univ">SEKOLAH TINGGI ILMU MANAJEMEN INDONESIA YAPMI</div>
          <div className="cover-prodi">PROGRAM STUDI {(student.prodi || "S1 MANAJEMEN").toUpperCase()}</div>
          <div className="cover-box">
            <div className="cover-title">BUNDLE DOKUMEN PERTANGGUNGJAWABAN RPL</div>
            <div className="cover-sub">ARSIP REKOGNISI PEMBELAJARAN LAMPAU — SIERRA</div>
          </div>
          <div className="cover-id">
            <table>
              <tbody>
                <tr><td className="b">Nama Lengkap</td><td>:</td><td className="b" style={{ textTransform: "uppercase" }}>{student.name}</td></tr>
                <tr><td className="b">No. Registrasi (No. Reg)</td><td>:</td><td className="b">{student.noReg}</td></tr>
                <tr><td className="b">Konsentrasi</td><td>:</td><td>{student.concentration}</td></tr>
                <tr><td className="b">Periode Akademik</td><td>:</td><td>{student.periodeName}</td></tr>
              </tbody>
            </table>
          </div>
          <div style={{ fontWeight: 800, color: "#062b66", letterSpacing: "0.08em" }}>
            MAKASSAR<br />{String(student.periodeName || "2026").toUpperCase()}
          </div>
        </div>
        {verifyLink && (
          <div className="b-footer">
            <span>Status: {bundleDoc?.status} (v{bundleDoc?.version || 1})</span>
            <span>Verifikasi Publik: {verifyLink}</span>
          </div>
        )}
      </div>

      {/* 2. DAFTAR ISI RESMI (URUTAN 1–11 SIERRA) */}
      <div className="b-paper page-break">
        {!isFinal && <div className="watermark">DRAFT — BELUM FINAL</div>}
        <div className="kop-bar">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo_stimi.png" alt="Logo STIMI YAPMI" />
          <div className="kop-center">
            <div className="kop-inst">STIMI YAPMI MAKASSAR</div>
            <div className="kop-title">DAFTAR ISI BUNDLE DOKUMEN RPL (URUTAN SIERRA)</div>
          </div>
        </div>
        <table className="b-table">
          <thead>
            <tr>
              <th style={{ width: 34 }}>No</th>
              <th>Nama Dokumen</th>
              <th style={{ width: 96 }}>Status</th>
            </tr>
          </thead>
          <tbody>
            {tocItems.map((item) => (
              <tr key={item.no}>
                <td className="c b">{item.no}</td>
                <td>
                  {item.title}
                  {item.href && (
                    <span className="no-print" style={{ marginLeft: 8 }}>
                      <Link href={item.href} target="_blank" style={{ color: "#0066cc", fontSize: "7.8pt", fontWeight: 700 }}>
                        Buka ↗
                      </Link>
                    </span>
                  )}
                </td>
                <td className="c b" style={{ color: item.ok ? "#059669" : "#d97706" }}>
                  {item.ok ? "Tersedia" : "Belum"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {penilais.length > 0 && (
          <>
            <div className="sec-bar">Tim Penilai Terlibat (F-04 / F-05)</div>
            <table className="b-table">
              <thead>
                <tr>
                  <th style={{ width: 34 }}>No</th>
                  <th>Nama Penilai</th>
                  <th style={{ width: 110 }}>NIDN / NIP</th>
                  <th style={{ width: 96 }}>Formulir</th>
                </tr>
              </thead>
              <tbody>
                {penilais.map((p: any, idx: number) => (
                  <tr key={p.userId}>
                    <td className="c">{idx + 1}</td>
                    <td className="b">{p.name}</td>
                    <td className="c">{p.nidn}</td>
                    <td className="c b">
                      {p.formCode}{" "}
                      <Link
                        href={p.formCode === "F-05" ? `/mahasiswa/cetak-f05/${p.userId}` : `/mahasiswa/cetak-f04/${p.userId}`}
                        target="_blank"
                        className="no-print"
                        style={{ color: "#0066cc", fontSize: "7.5pt", marginLeft: 4 }}
                      >
                        ↗
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        )}
      </div>

      {/* 3. RINGKASAN F-02 */}
      <div className="b-paper page-break">
        <div className="kop-bar">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo_stimi.png" alt="Logo STIMI YAPMI" />
          <div className="kop-center">
            <div className="kop-inst">STIMI YAPMI MAKASSAR</div>
            <div className="kop-title">RINGKASAN FORMULIR F-02 — DAFTAR MATA KULIAH DIAJUKAN</div>
          </div>
        </div>
        <table className="b-table">
          <thead>
            <tr>
              <th style={{ width: 32 }}>No</th>
              <th style={{ width: 76 }}>Kode</th>
              <th>Nama Mata Kuliah</th>
              <th style={{ width: 44 }}>Smt</th>
              <th style={{ width: 44 }}>SKS</th>
              <th style={{ width: 92 }}>Jalur</th>
            </tr>
          </thead>
          <tbody>
            {f02Items.map((mk: any, idx: number) => (
              <tr key={mk.matkulId}>
                <td className="c">{idx + 1}</td>
                <td className="b">{mk.kode}</td>
                <td>{mk.nama}</td>
                <td className="c">{mk.semester || "-"}</td>
                <td className="c b">{mk.sks}</td>
                <td className="c">{mk.jenisPengajuan}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <td colSpan={4} style={{ textAlign: "right" }}>TOTAL SKS DIAJUKAN</td>
              <td className="c">{f02Items.reduce((s: number, m: any) => s + Number(m.sks || 0), 0)}</td>
              <td className="c">{f02Items.length} MK</td>
            </tr>
          </tfoot>
        </table>
      </div>

      {/* 4. RINGKASAN F-03 & BA ASESMEN PER KLASTER */}
      {clusters.map((cluster: any, idx: number) => (
        <div className="b-paper page-break" key={cluster.klasterId}>
          <div className="kop-bar">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo_stimi.png" alt="Logo STIMI YAPMI" />
            <div className="kop-center">
              <div className="kop-inst">STIMI YAPMI MAKASSAR</div>
              <div className="kop-title">F-03 &amp; BERITA ACARA ASESMEN KLASTER {idx + 1}</div>
            </div>
          </div>
          <div className="sec-bar">{cluster.klasterName} — Penilai: {cluster.penilai.name} ({cluster.penilai.formCode})</div>
          <p style={{ fontSize: "8.4pt", margin: "0 0 8px", color: "#475569" }}>
            Pelaksanaan: <strong>{cluster.pelaksanaan.tanggal || "-"}</strong> · {cluster.pelaksanaan.waktu || "-"} · {cluster.pelaksanaan.lokasi || "-"} · Status Konfirmasi: <strong>{cluster.statusKonfirmasi}</strong>
          </p>
          <table className="b-table">
            <thead>
              <tr>
                <th style={{ width: 26 }}>No</th>
                <th style={{ width: 70 }}>Kode</th>
                <th>Mata Kuliah</th>
                <th style={{ width: 34 }}>SKS</th>
                <th style={{ width: 62 }}>VATM</th>
                <th style={{ width: 42 }}>Huruf</th>
                <th style={{ width: 44 }}>Angka</th>
                <th>Catatan Penilai</th>
              </tr>
            </thead>
            <tbody>
              {cluster.courses.map((mk: any, cIdx: number) => (
                <tr key={mk.matkulId}>
                  <td className="c">{cIdx + 1}</td>
                  <td className="b">{mk.kode}</td>
                  <td>{mk.nama}</td>
                  <td className="c b">{mk.sks}</td>
                  <td className="c">{(mk.statusValidasi || []).join(",") || "-"}</td>
                  <td className="c b" style={{ color: "#062b66" }}>{mk.nilaiHuruf}</td>
                  <td className="c">{mk.nilaiAngka || "-"}</td>
                  <td style={{ fontSize: "7.4pt" }}>{mk.catatanAsesor}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <td colSpan={3} style={{ textAlign: "right" }}>TOTAL / IPK KLASTER</td>
                <td className="c">{cluster.totalSks}</td>
                <td colSpan={2} className="c">IPK: {cluster.ipkKlaster.toFixed(2)}</td>
                <td colSpan={2} />
              </tr>
            </tfoot>
          </table>
        </div>
      ))}

      {/* 5. PERNYATAAN SANGGAHAN, BA PLENO, SK HASIL & NILAI TRANSFER */}
      <div className="b-paper page-break">
        <div className="kop-bar">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo_stimi.png" alt="Logo STIMI YAPMI" />
          <div className="kop-center">
            <div className="kop-inst">STIMI YAPMI MAKASSAR</div>
            <div className="kop-title">RINGKASAN KEPUTUSAN, PLENO &amp; NILAI TRANSFER (SIERRA)</div>
          </div>
        </div>

        <div className="sec-bar">A. Status Dokumen Penetapan</div>
        <table className="b-table">
          <tbody>
            <tr><td className="b" style={{ width: 220 }}>Keputusan Mahasiswa</td><td>{String(finalResult?.mahasiswaDecisionStatus || "BELUM DIBUAT").replace(/_/g, " ")} ({hasSanggahan ? "Pernah Sanggah — Selesai" : "Tanpa Sanggahan"})</td></tr>
            <tr><td className="b">Status Finalisasi Konversi</td><td>{finalResult?.statusFinalisasi || "BELUM ADA"}</td></tr>
            <tr><td className="b">BA Pleno RPL</td><td>{baPleno ? `${baPleno.skNumber} (${baPleno.status})` : "Belum di-generate"}</td></tr>
            <tr><td className="b">SK Hasil RPL</td><td>{skHasil ? `${skHasil.skNumber} (${skHasil.status})` : "Belum di-generate"}</td></tr>
            <tr><td className="b">Ringkasan SKS / IPK</td><td>Transfer: {finalResult?.totalSksTransfer || 0} SKS · Perolehan: {finalResult?.totalSksPerolehan || 0} SKS · Total Diakui: <strong>{finalResult?.totalSksDiakui || 0} SKS</strong> · IPK: <strong>{Number(assessmentSummary?.ipkRekognisi || 0).toFixed(2)}</strong></td></tr>
          </tbody>
        </table>

        <div className="sec-bar">B. Rekapitulasi Nilai Transfer &amp; Perolehan SKS</div>
        <table className="b-table">
          <thead>
            <tr>
              <th style={{ width: 28 }}>No</th>
              <th style={{ width: 72 }}>Kode</th>
              <th>Mata Kuliah</th>
              <th style={{ width: 38 }}>SKS</th>
              <th style={{ width: 42 }}>Huruf</th>
              <th style={{ width: 44 }}>Angka</th>
              <th style={{ width: 44 }}>Bobot</th>
              <th style={{ width: 82 }}>Jenis</th>
            </tr>
          </thead>
          <tbody>
            {(finalResult?.recognizedCourses || []).map((c: any, idx: number) => {
              const info = getGradeInfo(c.nilaiHuruf);
              return (
                <tr key={idx}>
                  <td className="c">{idx + 1}</td>
                  <td className="b">{c.kode}</td>
                  <td>{c.nama}</td>
                  <td className="c b">{c.sks}</td>
                  <td className="c b" style={{ color: "#062b66" }}>{c.nilaiHuruf}</td>
                  <td className="c">{c.nilaiAngka || info.score}</td>
                  <td className="c">{info.bobot.toFixed(2)}</td>
                  <td className="c">{c.jenisRekognisi === "Transfer SKS" ? "Transfer" : "Perolehan"}</td>
                </tr>
              );
            })}
          </tbody>
        </table>

        <div className="b-footer">
          <span>Dicetak: {today}</span>
          <span>REKSA STIMI — STIMI YAPMI Makassar{verifyLink ? ` · ${verifyLink}` : ""}</span>
        </div>
      </div>
    </>
  );
}
