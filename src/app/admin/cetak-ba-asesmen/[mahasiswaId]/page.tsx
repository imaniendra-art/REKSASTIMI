import { redirect } from "next/navigation";
import mongoose from "mongoose";
import { getSession } from "@/lib/session";
import { connectMongoDB } from "@/lib/mongodb";
import { User } from "@/models/User";
import { ApplicantProfile } from "@/models/ApplicantProfile";
import { PenilaiPlotting } from "@/models/PenilaiPlotting";
import { PenilaiProfile } from "@/models/PenilaiProfile";
import { F02Pengajuan } from "@/models/F02Pengajuan";
import { F03Evaluasi } from "@/models/F03Evaluasi";
import { Klaster } from "@/models/Klaster";
import { KlasterMatkul } from "@/models/KlasterMatkul";
import { MataKuliah } from "@/models/MataKuliah";
import { MatkulCpmk } from "@/models/MatkulCpmk";
import { Period } from "@/models/Period";
import { getGradeInfo } from "@/lib/grade-scale";
import { DocumentPreviewBar } from "@/components/document/DocumentPreviewBar";

export const dynamic = "force-dynamic";

export default async function CetakBaAsesmenPage({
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

  const [student, profile, plottings, f02Claims, f03List, activePeriod] = await Promise.all([
    User.findById(mahasiswaId).select("name username").lean(),
    ApplicantProfile.findOne({ userId: mahasiswaId }).populate("periodId").lean(),
    PenilaiPlotting.find({ mahasiswaId, status: { $ne: "Dibatalkan" } })
      .populate({ path: "penilaiId", select: "name", model: User })
      .populate({ path: "klasterId", select: "namaKlaster", model: Klaster })
      .lean(),
    F02Pengajuan.find({ userId: mahasiswaId }).lean(),
    F03Evaluasi.find({ userId: mahasiswaId }).lean(),
    Period.findOne({ isActive: true }).select("namaPeriode").lean(),
  ]);

  if (!student) {
    return <div style={{ padding: 40, textAlign: "center" }}>Mahasiswa tidak ditemukan.</div>;
  }

  const klasterIds = [...new Set((plottings as any[]).map((p) => p.klasterId?._id?.toString()).filter(Boolean))];
  const penilaiIds = [...new Set((plottings as any[]).map((p) => p.penilaiId?._id?.toString()).filter(Boolean))];

  const [klasterMatkuls, penilaiProfiles] = await Promise.all([
    klasterIds.length > 0 ? KlasterMatkul.find({ klasterId: { $in: klasterIds } }).lean() : Promise.resolve([]),
    penilaiIds.length > 0 ? PenilaiProfile.find({ userId: { $in: penilaiIds } }).lean() : Promise.resolve([]),
  ]);

  const allMatkulIds = [...new Set((klasterMatkuls as any[]).map((km) => km.matkulId?.toString()).filter(Boolean))];
  const [matkuls, cpmks] =
    allMatkulIds.length > 0
      ? await Promise.all([
          MataKuliah.find({ _id: { $in: allMatkulIds } }).sort({ kode: 1 }).lean(),
          MatkulCpmk.find({ matkulId: { $in: allMatkulIds } }).sort({ nomorUrut: 1 }).lean(),
        ])
      : [[], []];

  const matkulMap = new Map((matkuls as any[]).map((m) => [m._id.toString(), m]));
  const penilaiProfileMap = new Map((penilaiProfiles as any[]).map((pp) => [pp.userId.toString(), pp]));
  const f02Set = new Set((f02Claims as any[]).map((f) => f.matkulId?.toString()));

  const studentName = (student as any).name || "-";
  const noReg = (profile as any)?.registrationNumber || (profile as any)?.nim || (student as any).username || "-";
  const prodi = (profile as any)?.programStudi || "S1 Manajemen";
  const periode = (profile as any)?.periodId?.namaPeriode || (activePeriod as any)?.namaPeriode || "2026";
  const today = new Date().toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });

  const clusters = (plottings as any[]).map((plot) => {
    const kId = plot.klasterId?._id?.toString() || "";
    const pId = plot.penilaiId?._id?.toString() || "";
    const pp: any = penilaiProfileMap.get(pId);
    const kmIds = (klasterMatkuls as any[])
      .filter((km) => km.klasterId?.toString() === kId)
      .map((km) => km.matkulId?.toString());
    const activeIds = kmIds.filter((id) => f02Set.size === 0 || f02Set.has(id));

    let totalSks = 0;
    let totalMutu = 0;
    let pelaksanaan = { tanggal: "-", waktu: "-", lokasi: "-" };

    const courses = activeIds
      .map((mid) => {
        const mk: any = matkulMap.get(mid);
        if (!mk) return null;
        const f03: any = (f03List as any[]).find((f) => f.klasterId?.toString() === kId && f.courseId?.toString() === mid);
        const info = getGradeInfo(f03?.nilaiHuruf);
        const sks = Number(mk.sks || 0);
        totalSks += sks;
        totalMutu += info.bobot * sks;
        if (pelaksanaan.tanggal === "-" && f03?.tanggalPenilaian) {
          pelaksanaan = {
            tanggal: new Date(f03.tanggalPenilaian).toLocaleDateString("id-ID", {
              day: "numeric",
              month: "long",
              year: "numeric",
            }),
            waktu: f03.waktuPenilaian || "-",
            lokasi: f03.lokasiPenilaian || "-",
          };
        }
        const mCpmks = (cpmks as any[])
          .filter((c) => c.matkulId?.toString() === mid)
          .map((c) => c.deskripsiCpmk || c.deskripsi)
          .filter(Boolean);
        return {
          kode: mk.kode,
          nama: mk.namaMatkul,
          sks,
          huruf: f03?.nilaiHuruf || "-",
          angka: info.score,
          bobot: info.bobot,
          catatan: f03?.catatanAsesor || "-",
          cpmks: mCpmks,
        };
      })
      .filter(Boolean) as Array<{
      kode: string;
      nama: string;
      sks: number;
      huruf: string;
      angka: number;
      bobot: number;
      catatan: string;
      cpmks: string[];
    }>;

    return {
      klasterName: plot.klasterId?.namaKlaster || "-",
      penilaiName: pp?.namaLengkap || plot.penilaiId?.name || "-",
      penilaiNidn: pp?.nidn || pp?.nik || "-",
      scanTtdUrl: pp?.scanTtdUrl || "",
      pelaksanaan,
      courses,
      totalSks,
      ipk: totalSks > 0 ? (totalMutu / totalSks).toFixed(2) : "0.00",
    };
  });

  return (
    <>
      <style>{printCss}</style>
      <DocumentPreviewBar
        code="BA ASESMEN"
        title="Berita Acara Asesmen Gabungan (Per Klaster)"
        studentName={studentName}
        registrationNumber={noReg}
      />

      <div className="wrap">
        {clusters.map((cluster, idx) => (
          <div className="paper" key={`${cluster.klasterName}-${idx}`}>
            <div className="kop-bar">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/logo_stimi.png" alt="Logo STIMI YAPMI" />
              <div className="kop-center">
                <div className="kop-inst">STIMI YAPMI MAKASSAR</div>
                <div className="kop-title">BERITA ACARA ASESMEN PORTOFOLIO RPL</div>
                <div className="kop-sub">Program Studi {prodi} · Periode {periode}</div>
              </div>
            </div>

            <div className="sec-bar">Klaster {idx + 1}: {cluster.klasterName}</div>

            <div className="meta-grid">
              <div><span>Nama Asesi</span><strong>: {studentName}</strong></div>
              <div><span>No. Registrasi</span><strong>: {noReg}</strong></div>
              <div><span>Tanggal Asesmen</span><strong>: {cluster.pelaksanaan.tanggal}</strong></div>
              <div><span>Waktu / Lokasi</span><strong>: {cluster.pelaksanaan.waktu} · {cluster.pelaksanaan.lokasi}</strong></div>
            </div>

            <table className="tbl">
              <thead>
                <tr>
                  <th style={{ width: 28 }}>No</th>
                  <th style={{ width: 72 }}>Kode</th>
                  <th>Mata Kuliah &amp; CPMK</th>
                  <th style={{ width: 38 }}>SKS</th>
                  <th style={{ width: 42 }}>Huruf</th>
                  <th style={{ width: 42 }}>Angka</th>
                  <th style={{ width: 44 }}>Bobot</th>
                  <th style={{ width: 155 }}>Catatan Penilai</th>
                </tr>
              </thead>
              <tbody>
                {cluster.courses.map((mk, cIdx) => (
                  <tr key={`${mk.kode}-${cIdx}`}>
                    <td className="c">{cIdx + 1}</td>
                    <td className="b">{mk.kode}</td>
                    <td>
                      <div className="b">{mk.nama}</div>
                      {mk.cpmks.length > 0 && (
                        <ul className="cpmk-list">
                          {mk.cpmks.slice(0, 4).map((line, lIdx) => (
                            <li key={lIdx}>{line}</li>
                          ))}
                        </ul>
                      )}
                    </td>
                    <td className="c b">{mk.sks}</td>
                    <td className="c b" style={{ color: "#062b66" }}>{mk.huruf}</td>
                    <td className="c">{mk.angka || "-"}</td>
                    <td className="c">{mk.bobot.toFixed(2)}</td>
                    <td style={{ fontSize: "7.5pt", lineHeight: 1.35 }}>{mk.catatan}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <td colSpan={3} style={{ textAlign: "right", fontWeight: 800 }}>TOTAL SKS / IPK KLASTER</td>
                  <td className="c b">{cluster.totalSks}</td>
                  <td colSpan={2} style={{ textAlign: "right", fontWeight: 700 }}>IPK Klaster</td>
                  <td className="c b" style={{ color: "#062b66" }}>{cluster.ipk}</td>
                  <td />
                </tr>
              </tfoot>
            </table>

            <div className="sign-row">
              <div className="sign-col">
                Asesi / Calon Mahasiswa,
                <div className="sig-space" />
                <strong style={{ textDecoration: "underline" }}>{studentName}</strong><br />
                <span>No. Reg: {noReg}</span>
              </div>
              <div className="sign-col">
                Makassar, {cluster.pelaksanaan.tanggal !== "-" ? cluster.pelaksanaan.tanggal : today}<br />
                Tim Penilai RPL,
                <div className="sig-space">
                  {cluster.scanTtdUrl && (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img src={cluster.scanTtdUrl} alt="TTD Penilai" style={{ maxHeight: 54, maxWidth: 160, objectFit: "contain" }} />
                  )}
                </div>
                <strong style={{ textDecoration: "underline" }}>{cluster.penilaiName}</strong><br />
                <span>NIDN/NIP: {cluster.penilaiNidn}</span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}

const printCss = `
@page { size: A4 portrait; margin: 15mm; }
html, body, body:not(.dark), .dark body, [data-mode="dark"] body {
  margin: 0 !important;
  padding: 0 !important;
  background: #334155 !important;
  background-image: none !important;
  font-family: 'Inter', system-ui, -apple-system, sans-serif;
  color: #0b1f3a;
}
.wrap { padding: 24px 12px 48px; }
.paper {
  width: 210mm;
  max-width: 100%;
  min-height: 265mm;
  margin: 0 auto 28px;
  padding: 16mm 18mm;
  background: #ffffff;
  box-shadow: 0 10px 35px rgba(0, 0, 0, 0.35);
  border-radius: 4px;
  box-sizing: border-box;
  page-break-after: always;
}
.paper:last-child { page-break-after: auto; }
.kop-bar {
  display: flex;
  align-items: center;
  gap: 12px;
  padding-bottom: 10px;
  margin-bottom: 14px;
  border-bottom: 3px solid #062b66;
  box-shadow: 0 2.5px 0 #c59b27;
}
.kop-bar img { width: 52px; height: 52px; object-fit: contain; flex-shrink: 0; }
.kop-center { flex: 1; text-align: center; }
.kop-inst { font-size: 10.5pt; font-weight: 800; color: #062b66; }
.kop-title { font-size: 12.5pt; font-weight: 900; color: #062b66; margin-top: 2px; }
.kop-sub { font-size: 8.5pt; color: #475569; margin-top: 2px; font-weight: 600; }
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
  margin-bottom: 10px;
  -webkit-print-color-adjust: exact;
  print-color-adjust: exact;
}
.meta-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 4px 16px;
  font-size: 8.5pt;
  margin-bottom: 12px;
}
.meta-grid div { display: grid; grid-template-columns: 105px 1fr; }
.meta-grid span { color: #3b5578; font-weight: 600; }
.tbl { width: 100%; border-collapse: collapse; font-size: 8pt; }
.tbl th, .tbl td { border: 1px solid #334155; padding: 5px 6px; vertical-align: top; }
.tbl th {
  background: #062b66 !important;
  color: #ffffff !important;
  text-align: center;
  font-size: 7.5pt;
  text-transform: uppercase;
  -webkit-print-color-adjust: exact;
  print-color-adjust: exact;
}
.tbl tfoot td { background: #eaf1fb !important; border-top: 2px solid #062b66; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
.cpmk-list { margin: 3px 0 0; padding-left: 14px; font-size: 7pt; color: #475569; line-height: 1.3; }
.c { text-align: center; }
.b { font-weight: 700; }
.sign-row { display: flex; justify-content: space-between; margin-top: 32px; font-size: 8.8pt; }
.sign-col { width: 220px; text-align: center; }
.sig-space { height: 58px; display: flex; align-items: center; justify-content: center; }
@media print {
  html, body, body:not(.dark), .dark body, [data-mode="dark"] body { background: #ffffff !important; }
  .wrap { padding: 0; }
  .paper { width: auto; min-height: auto; margin: 0; padding: 0; box-shadow: none; border-radius: 0; }
}
`;
