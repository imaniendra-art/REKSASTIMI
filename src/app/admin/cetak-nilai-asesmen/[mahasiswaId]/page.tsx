import { redirect } from "next/navigation";
import mongoose from "mongoose";
import { getSession } from "@/lib/session";
import { connectMongoDB } from "@/lib/mongodb";
import { User } from "@/models/User";
import { ApplicantProfile } from "@/models/ApplicantProfile";
import { PenilaiPlotting } from "@/models/PenilaiPlotting";
import { F02Pengajuan } from "@/models/F02Pengajuan";
import { F03Evaluasi } from "@/models/F03Evaluasi";
import { Klaster } from "@/models/Klaster";
import { KlasterMatkul } from "@/models/KlasterMatkul";
import { MataKuliah } from "@/models/MataKuliah";
import { RplFinalResult } from "@/models/RplFinalResult";
import { Period } from "@/models/Period";
import { getGradeInfo } from "@/lib/grade-scale";
import { DocumentPreviewBar } from "@/components/document/DocumentPreviewBar";

export const dynamic = "force-dynamic";

export default async function CetakNilaiAsesmenPage({
  params,
}: {
  params: Promise<{ mahasiswaId: string }>;
}) {
  const session = await getSession();
  if (!session || session.role !== "admin") redirect("/login");

  const { mahasiswaId } = await params;
  if (!mongoose.Types.ObjectId.isValid(mahasiswaId)) {
    return <div style={{ padding: 40, textAlign: "center" }}>ID mahasiswa tidak valid.</div>;
  }

  await connectMongoDB();

  const [student, profile, plottings, f02Claims, f03List, finalResult, activePeriod] = await Promise.all([
    User.findById(mahasiswaId).select("name username").lean(),
    ApplicantProfile.findOne({ userId: mahasiswaId }).populate("periodId").lean(),
    PenilaiPlotting.find({ mahasiswaId, status: { $ne: "Dibatalkan" } })
      .populate({ path: "penilaiId", select: "name", model: User })
      .populate({ path: "klasterId", select: "namaKlaster", model: Klaster })
      .lean(),
    F02Pengajuan.find({ userId: mahasiswaId }).lean(),
    F03Evaluasi.find({ userId: mahasiswaId }).lean(),
    RplFinalResult.findOne({ mahasiswaId }).sort({ createdAt: -1 }).lean(),
    Period.findOne({ isActive: true }).select("namaPeriode").lean(),
  ]);

  if (!student) {
    return <div style={{ padding: 40, textAlign: "center" }}>Mahasiswa tidak ditemukan.</div>;
  }

  const klasterIds = [...new Set((plottings as any[]).map((p) => p.klasterId?._id?.toString()).filter(Boolean))];
  const klasterMatkuls =
    klasterIds.length > 0 ? await KlasterMatkul.find({ klasterId: { $in: klasterIds } }).lean() : [];
  const matkulIds = [
    ...new Set([
      ...(f02Claims as any[]).map((f) => f.matkulId?.toString()).filter(Boolean),
      ...(klasterMatkuls as any[]).map((km) => km.matkulId?.toString()).filter(Boolean),
    ]),
  ];
  const matkuls =
    matkulIds.length > 0 ? await MataKuliah.find({ _id: { $in: matkulIds } }).sort({ semester: 1, kode: 1 }).lean() : [];

  const recognizedMap = new Map(
    ((finalResult as any)?.recognizedCourses || []).map((rc: any) => [rc.courseId?.toString(), rc])
  );
  const f02Set = new Set((f02Claims as any[]).map((f) => f.matkulId?.toString()));
  const plotByKlaster = new Map((plottings as any[]).map((p) => [p.klasterId?._id?.toString(), p]));
  const klasterByMatkul = new Map<string, string>();
  for (const km of klasterMatkuls as any[]) {
    klasterByMatkul.set(km.matkulId?.toString(), km.klasterId?.toString());
  }

  const rows = (matkuls as any[])
    .filter((m) => f02Set.size === 0 || f02Set.has(m._id.toString()))
    .map((m) => {
      const mid = m._id.toString();
      const kid = klasterByMatkul.get(mid) || "";
      const plot: any = plotByKlaster.get(kid);
      const f03: any = (f03List as any[]).find((f) => f.courseId?.toString() === mid);
      const rc: any = recognizedMap.get(mid);
      const huruf = rc?.nilaiHuruf || f03?.nilaiHuruf || "-";
      const info = getGradeInfo(huruf);
      const sks = Number(m.sks || 0);
      return {
        kode: m.kode,
        nama: m.namaMatkul,
        semester: Number(m.semester || 0),
        sks,
        klasterName: plot?.klasterId?.namaKlaster || "-",
        penilaiName: plot?.penilaiId?.name || "-",
        jenis: rc?.jenisRekognisi || "Perolehan SKS",
        huruf,
        angka: rc?.nilaiAngka || info.score,
        bobot: info.bobot,
        mutu: Number((info.bobot * sks).toFixed(2)),
      };
    });

  const totalSks = rows.reduce((s, r) => s + r.sks, 0);
  const totalMutu = rows.reduce((s, r) => s + r.mutu, 0);
  const transferSks = rows.filter((r) => r.jenis === "Transfer SKS").reduce((s, r) => s + r.sks, 0);
  const perolehanSks = totalSks - transferSks;
  const ipk = totalSks > 0 ? (totalMutu / totalSks).toFixed(2) : "0.00";

  const studentName = (student as any).name || "-";
  const noReg = (profile as any)?.registrationNumber || (profile as any)?.nim || (student as any).username || "-";
  const prodi = (profile as any)?.programStudi || "S1 Manajemen";
  const concentration = (profile as any)?.concentration || "-";
  const periode = (profile as any)?.periodId?.namaPeriode || (activePeriod as any)?.namaPeriode || "2026";
  const today = new Date().toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });

  return (
    <>
      <style>{printCss}</style>
      <DocumentPreviewBar
        code="NILAI ASESMEN"
        title="Daftar Nilai Asesmen RPL (Landscape)"
        studentName={studentName}
        registrationNumber={noReg}
      />

      <div className="sheet-landscape">
        <div className="kop-bar">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo_stimi.png" alt="Logo STIMI YAPMI" />
          <div className="kop-center">
            <div className="kop-inst">SEKOLAH TINGGI ILMU MANAJEMEN INDONESIA (STIMI) YAPMI MAKASSAR</div>
            <div className="kop-title">DAFTAR NILAI ASESMEN REKOGNISI PEMBELAJARAN LAMPAU (RPL)</div>
            <div className="kop-sub">Program Studi {prodi} · Periode {periode}</div>
          </div>
        </div>

        <div className="meta-grid">
          <div><span>Nama Lengkap</span><strong>: {studentName}</strong></div>
          <div><span>No. Registrasi</span><strong>: {noReg}</strong></div>
          <div><span>Konsentrasi</span><strong>: {concentration}</strong></div>
          <div><span>Total SKS Diakui</span><strong>: {totalSks} SKS (Transfer: {transferSks} · Perolehan: {perolehanSks})</strong></div>
        </div>

        <table className="tbl">
          <thead>
            <tr>
              <th style={{ width: 32 }}>No</th>
              <th style={{ width: 78 }}>Kode</th>
              <th>Mata Kuliah</th>
              <th style={{ width: 42 }}>Smt</th>
              <th style={{ width: 42 }}>SKS</th>
              <th>Klaster</th>
              <th>Tim Penilai</th>
              <th style={{ width: 96 }}>Jenis</th>
              <th style={{ width: 48 }}>Huruf</th>
              <th style={{ width: 48 }}>Angka</th>
              <th style={{ width: 48 }}>Bobot</th>
              <th style={{ width: 52 }}>Mutu</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={`${r.kode}-${i}`}>
                <td className="c">{i + 1}</td>
                <td className="b">{r.kode}</td>
                <td>{r.nama}</td>
                <td className="c">{r.semester || "-"}</td>
                <td className="c b">{r.sks}</td>
                <td>{r.klasterName}</td>
                <td>{r.penilaiName}</td>
                <td className="c">{r.jenis === "Transfer SKS" ? "Transfer" : "Perolehan"}</td>
                <td className="c b" style={{ color: "#062b66" }}>{r.huruf}</td>
                <td className="c">{r.angka || "-"}</td>
                <td className="c">{r.bobot.toFixed(2)}</td>
                <td className="c b">{r.mutu.toFixed(2)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <td colSpan={4} style={{ textAlign: "right", fontWeight: 800 }}>TOTAL / IPK REKOGNISI</td>
              <td className="c b">{totalSks}</td>
              <td colSpan={5} style={{ textAlign: "right", fontWeight: 700 }}>Indeks Prestasi Rekognisi (IPK)</td>
              <td className="c b" style={{ color: "#062b66" }}>{ipk}</td>
              <td className="c b">{totalMutu.toFixed(2)}</td>
            </tr>
          </tfoot>
        </table>

        <div className="sign-row">
          <div className="sign-col">
            Mengetahui,<br />Ketua Program Studi {prodi}
            <div className="sig-space" />
            <strong>( .......................................... )</strong>
          </div>
          <div className="sign-col">
            Makassar, {today}<br />Pengelola / Komite RPL
            <div className="sig-space" />
            <strong>( .......................................... )</strong>
          </div>
        </div>

        <div className="foot-note">
          Dicetak resmi melalui REKSA STIMI — STIMI YAPMI Makassar · Dokumen Lampiran Pertanggungjawaban SIERRA
        </div>
      </div>
    </>
  );
}

const printCss = `
@page { size: A4 landscape; margin: 12mm; }
html, body, body:not(.dark), .dark body, [data-mode="dark"] body {
  margin: 0 !important;
  padding: 0 !important;
  background: #334155 !important;
  background-image: none !important;
  font-family: 'Inter', system-ui, -apple-system, sans-serif;
  color: #0b1f3a;
}
.sheet-landscape {
  width: 297mm;
  min-height: 210mm;
  margin: 24px auto 40px;
  padding: 14mm 16mm;
  background: #ffffff;
  box-shadow: 0 10px 35px rgba(0, 0, 0, 0.35);
  border-radius: 4px;
  box-sizing: border-box;
}
.kop-bar {
  display: flex;
  align-items: center;
  gap: 14px;
  padding-bottom: 10px;
  margin-bottom: 14px;
  border-bottom: 3px solid #062b66;
  box-shadow: 0 2.5px 0 #c59b27;
}
.kop-bar img { width: 54px; height: 54px; object-fit: contain; flex-shrink: 0; }
.kop-center { flex: 1; text-align: center; }
.kop-inst { font-size: 11pt; font-weight: 800; color: #062b66; letter-spacing: 0.03em; }
.kop-title { font-size: 13pt; font-weight: 900; color: #062b66; margin-top: 2px; letter-spacing: 0.04em; }
.kop-sub { font-size: 8.5pt; color: #475569; margin-top: 2px; font-weight: 600; }
.meta-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 4px 20px;
  padding: 10px 14px;
  background: #eaf1fb;
  border-left: 4px solid #062b66;
  border-radius: 4px 8px 8px 4px;
  margin-bottom: 12px;
  font-size: 9pt;
  -webkit-print-color-adjust: exact;
  print-color-adjust: exact;
}
.meta-grid div { display: grid; grid-template-columns: 125px 1fr; }
.meta-grid span { color: #3b5578; font-weight: 600; }
.tbl { width: 100%; border-collapse: collapse; font-size: 8pt; }
.tbl th, .tbl td { border: 1px solid #334155; padding: 5px 6px; vertical-align: middle; }
.tbl th {
  background: #062b66 !important;
  color: #ffffff !important;
  text-align: center;
  font-weight: 700;
  font-size: 7.5pt;
  text-transform: uppercase;
  -webkit-print-color-adjust: exact;
  print-color-adjust: exact;
}
.tbl tbody tr:nth-child(even) { background: #f8fafc; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
.tbl tfoot td { background: #eaf1fb !important; border-top: 2px solid #062b66; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
.c { text-align: center; }
.b { font-weight: 700; }
.sign-row { display: flex; justify-content: space-between; margin-top: 22px; font-size: 9pt; }
.sign-col { width: 250px; text-align: center; }
.sig-space { height: 52px; }
.foot-note { margin-top: 16px; padding-top: 8px; border-top: 1px solid #cbd5e1; font-size: 7.5pt; color: #64748b; text-align: center; font-style: italic; }
@media print {
  html, body, body:not(.dark), .dark body, [data-mode="dark"] body { background: #ffffff !important; }
  .sheet-landscape { width: auto; min-height: auto; margin: 0; padding: 0; box-shadow: none; border-radius: 0; }
}
`;
