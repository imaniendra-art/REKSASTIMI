"use client";

import { useEffect, useState, use } from "react";
import { DocumentPreviewBar } from "@/components/document/DocumentPreviewBar";
import { getGradeInfo } from "@/lib/grade-scale";

export default function PreviewLampiranKonversi({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`/api/admin/finalisasi-rpl/${id}`)
      .then(async (res) => {
        if (res.ok) {
          const json = await res.json();
          setData(json.data);
        }
      })
      .catch((e) => console.error(e))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <div style={{ padding: 40, textAlign: "center" }}>Memuat lembar nilai transfer &amp; perolehan...</div>;
  if (!data) return <div style={{ padding: 40, textAlign: "center", color: "var(--md-error)" }}>Data tidak ditemukan.</div>;

  const courses = (data.recognizedCourses || []) as any[];
  const studentName = data.mahasiswa?.name || data.mahasiswaId?.name || "-";
  const noReg = data.mahasiswa?.username || data.mahasiswaId?.username || "-";
  const totalSks = Number(data.totalSksDiakui || 0);
  const totalMutu = courses.reduce((sum, c) => sum + getGradeInfo(c.nilaiHuruf).bobot * Number(c.sks || 0), 0);
  const ipk = totalSks > 0 ? (totalMutu / totalSks).toFixed(2) : "0.00";
  const today = new Date().toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });

  return (
    <>
      <style dangerouslySetInnerHTML={{
        __html: `
          @page { size: A4 portrait; margin: 15mm; }
          html, body, body:not(.dark), .dark body, [data-mode="dark"] body {
            margin: 0 !important;
            padding: 0 !important;
            background: #334155 !important;
            background-image: none !important;
            font-family: 'Inter', system-ui, -apple-system, sans-serif;
            color: #0b1f3a;
          }
          .lt-paper {
            background: #ffffff;
            width: 210mm;
            max-width: 100%;
            min-height: 297mm;
            margin: 24px auto 40px;
            padding: 16mm 18mm;
            box-sizing: border-box;
            box-shadow: 0 10px 35px rgba(0, 0, 0, 0.35);
            border-radius: 4px;
          }
          .lt-kop {
            display: flex;
            align-items: center;
            gap: 12px;
            padding-bottom: 10px;
            margin-bottom: 16px;
            border-bottom: 3px solid #062b66;
            box-shadow: 0 2.5px 0 #c59b27;
          }
          .lt-kop img { width: 54px; height: 54px; object-fit: contain; flex-shrink: 0; }
          .lt-kop-text { flex: 1; text-align: center; }
          .lt-kop-inst { font-size: 11pt; font-weight: 800; color: #062b66; }
          .lt-kop-title { font-size: 13pt; font-weight: 900; color: #062b66; margin-top: 2px; }
          .lt-kop-sub { font-size: 8.5pt; color: #475569; margin-top: 2px; font-weight: 600; }
          .lt-meta {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 5px 18px;
            background: #eaf1fb;
            border-left: 4px solid #062b66;
            padding: 10px 14px;
            border-radius: 4px 8px 8px 4px;
            font-size: 9pt;
            margin-bottom: 16px;
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }
          .lt-meta div { display: grid; grid-template-columns: 115px 1fr; }
          .lt-meta span { color: #3b5578; font-weight: 600; }
          .lt-table { width: 100%; border-collapse: collapse; font-size: 8.5pt; }
          .lt-table th, .lt-table td { border: 1px solid #334155; padding: 6px 8px; vertical-align: middle; }
          .lt-table th {
            background: #062b66 !important;
            color: #ffffff !important;
            font-size: 7.8pt;
            text-transform: uppercase;
            text-align: center;
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }
          .lt-table tbody tr:nth-child(even) { background: #f8fafc; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
          .lt-table tfoot td { background: #eaf1fb !important; border-top: 2px solid #062b66; font-weight: 800; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
          .c { text-align: center; }
          .b { font-weight: 700; }
          .lt-sign { display: flex; justify-content: space-between; margin-top: 40px; font-size: 9.2pt; }
          .lt-sign-box { width: 230px; text-align: center; }
          .lt-sig-space { height: 64px; }
          @media print {
            html, body, body:not(.dark), .dark body, [data-mode="dark"] body { background: #ffffff !important; }
            .lt-paper { margin: 0; padding: 0; box-shadow: none; width: auto; min-height: auto; border-radius: 0; }
          }
        `,
      }} />

      <DocumentPreviewBar
        code="NILAI TRANSFER"
        title="Lampiran Nilai Transfer & Perolehan RPL"
        studentName={studentName}
        registrationNumber={noReg}
      />

      <div className="lt-paper">
        <div className="lt-kop">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo_stimi.png" alt="Logo STIMI YAPMI" />
          <div className="lt-kop-text">
            <div className="lt-kop-inst">SEKOLAH TINGGI ILMU MANAJEMEN INDONESIA (STIMI) YAPMI MAKASSAR</div>
            <div className="lt-kop-title">LEMBAR NILAI TRANSFER &amp; PEROLEHAN SKS (RPL)</div>
            <div className="lt-kop-sub">Status Finalisasi: {data.statusFinalisasi} · Lampiran Pelaporan SIERRA</div>
          </div>
        </div>

        <div className="lt-meta">
          <div><span>Nama Lengkap</span><strong>: {studentName}</strong></div>
          <div><span>No. Reg / NIM</span><strong>: {noReg}</strong></div>
          <div><span>Transfer SKS</span><strong>: {data.totalSksTransfer || 0} SKS</strong></div>
          <div><span>Perolehan SKS</span><strong>: {data.totalSksPerolehan || 0} SKS</strong></div>
          <div><span>Total Diakui</span><strong>: {totalSks} SKS</strong></div>
          <div><span>IPK Rekognisi</span><strong>: {ipk}</strong></div>
        </div>

        <table className="lt-table">
          <thead>
            <tr>
              <th style={{ width: 32 }}>No</th>
              <th style={{ width: 76 }}>Kode</th>
              <th>Mata Kuliah</th>
              <th style={{ width: 40 }}>SKS</th>
              <th style={{ width: 44 }}>Huruf</th>
              <th style={{ width: 46 }}>Angka</th>
              <th style={{ width: 46 }}>Bobot</th>
              <th style={{ width: 92 }}>Jenis</th>
              <th style={{ width: 110 }}>Asal Sumber</th>
            </tr>
          </thead>
          <tbody>
            {courses.map((c, idx) => {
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
                  <td>{c.sumber || "-"}</td>
                </tr>
              );
            })}
          </tbody>
          <tfoot>
            <tr>
              <td colSpan={3} style={{ textAlign: "right" }}>TOTAL SKS / MUTU DIAKUI</td>
              <td className="c">{totalSks}</td>
              <td colSpan={2} style={{ textAlign: "right" }}>IPK</td>
              <td className="c" style={{ color: "#062b66" }}>{ipk}</td>
              <td colSpan={2} className="c">{totalMutu.toFixed(2)} Mutu</td>
            </tr>
          </tfoot>
        </table>

        <div className="lt-sign">
          <div className="lt-sign-box">
            Mengetahui,<br />Ketua STIMI YAPMI Makassar
            <div className="lt-sig-space" />
            <strong>( .......................................... )</strong>
          </div>
          <div className="lt-sign-box">
            Makassar, {today}<br />Ketua Program Studi
            <div className="lt-sig-space" />
            <strong>( .......................................... )</strong>
          </div>
        </div>
      </div>
    </>
  );
}
