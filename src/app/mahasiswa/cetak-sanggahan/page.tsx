import { redirect } from "next/navigation";
import mongoose from "mongoose";
import { getSession } from "@/lib/session";
import { connectMongoDB } from "@/lib/mongodb";
import { ApplicantProfile } from "@/models/ApplicantProfile";
import { RplFinalResult } from "@/models/RplFinalResult";
import { RplSanggahan } from "@/models/RplSanggahan";
import { Period } from "@/models/Period";
import { DocumentPreviewBar } from "@/components/document/DocumentPreviewBar";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  const session = await getSession();
  const nama = session?.name || "Mahasiswa";
  return {
    title: `Surat Pernyataan Hasil RPL - ${nama}`,
  };
}

export default async function CetakSanggahanPage({
  searchParams,
}: {
  searchParams: Promise<{ id?: string }>;
}) {
  const session = await getSession();
  if (!session || session.role !== "mahasiswa") {
    redirect("/login");
  }

  await connectMongoDB();
  const { id } = await searchParams;

  const query: any = {
    mahasiswaId: session.id,
    mahasiswaDecisionStatus: { $ne: "BELUM_DIKIRIM" },
  };
  if (id && mongoose.Types.ObjectId.isValid(id)) {
    query._id = id;
  }

  const [finalResult, profile] = await Promise.all([
    RplFinalResult.findOne(query).sort({ createdAt: -1 }).lean(),
    ApplicantProfile.findOne({ userId: session.id }).lean(),
  ]);

  if (!finalResult) {
    return (
      <div style={{ padding: 48, textAlign: "center", fontFamily: "system-ui, sans-serif" }}>
        <h2>Data Hasil Konversi RPL Belum Tersedia</h2>
        <p>Surat Pernyataan Hasil &amp; Sanggahan baru dapat dicetak setelah draf hasil konversi dikirimkan kepada Anda.</p>
      </div>
    );
  }

  const [period, sanggahans] = await Promise.all([
    (finalResult as any).periodId
      ? Period.findById((finalResult as any).periodId).select("namaPeriode").lean()
      : Promise.resolve(null),
    RplSanggahan.find({ finalResultId: (finalResult as any)._id }).sort({ createdAt: -1 }).lean(),
  ]);

  const identity: any = (profile as any)?.identity || {};
  const studentName = identity.fullName || session.name || "-";
  const noReg = (profile as any)?.registrationNumber || (profile as any)?.nim || session.username || "-";
  const prodi = (profile as any)?.programStudi || "S1 Manajemen";
  const concentration = (profile as any)?.concentration || "";
  const periode = (period as any)?.namaPeriode || (profile as any)?.periodName || "2026";
  const isAccepted = (finalResult as any).mahasiswaDecisionStatus === "DITERIMA";
  const hasSanggahan = (sanggahans as any[]).some((s) => s.decision === "AJUKAN_SANGGAHAN");
  const tanggal = new Date((finalResult as any).acceptedAt || Date.now()).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  return (
    <>
      <style>{printCss}</style>
      <DocumentPreviewBar
        code="PERNYATAAN"
        title="Surat Pernyataan Hasil & Sanggahan RPL"
        studentName={studentName}
        registrationNumber={noReg}
      />

      <div className="document-container">
        {/* Sampul Resmi (Identik F-01 / F-02 / F-03 / F-07) */}
        <div className="cover-page">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo_stimi.png" alt="Logo STIMI" className="cover-logo" />

          <div className="cover-univ">SEKOLAH TINGGI ILMU MANAJEMEN INDONESIA YAPMI</div>
          <div className="cover-prodi">PROGRAM STUDI {prodi.toUpperCase()}</div>

          <div className="cover-title-box">
            <div className="cover-title">SURAT PERNYATAAN HASIL &amp; SANGGAHAN</div>
            <div className="cover-subtitle">REKOGNISI PEMBELAJARAN LAMPAU</div>
          </div>

          <div className="cover-identity">
            <div><strong>Pemohon:</strong></div>
            <table>
              <tbody>
                <tr>
                  <td>Nama Lengkap</td>
                  <td>:</td>
                  <td style={{ fontWeight: "bold", textTransform: "uppercase", fontSize: "14pt" }}>{studentName}</td>
                </tr>
                <tr>
                  <td>Nomor Registrasi (No. Reg)</td>
                  <td>:</td>
                  <td style={{ fontWeight: "bold", fontSize: "14pt" }}>{noReg}</td>
                </tr>
              </tbody>
            </table>
          </div>

          <div className="cover-footer">
            MAKASSAR<br />
            {periode.toUpperCase()}
          </div>
        </div>

        {/* Halaman Isi */}
        <div className="title-doc">
          SURAT PERNYATAAN HASIL REKOGNISI PEMBELAJARAN LAMPAU
        </div>

        <div className="content">
          <div className="section-title">A. IDENTITAS PEMOHON</div>
          <table className="table-id">
            <tbody>
              <tr>
                <td className="label-col">Nama Lengkap</td>
                <td className="colon-col">:</td>
                <td style={{ fontWeight: "bold", textTransform: "uppercase" }}>{studentName}</td>
              </tr>
              <tr>
                <td className="label-col">Nomor Registrasi (No. Reg)</td>
                <td className="colon-col">:</td>
                <td style={{ fontWeight: "bold" }}>{noReg}</td>
              </tr>
              <tr>
                <td className="label-col">Program Studi</td>
                <td className="colon-col">:</td>
                <td>{prodi}{concentration ? ` (Konsentrasi: ${concentration})` : ""}</td>
              </tr>
              <tr>
                <td className="label-col">Jalur Masuk</td>
                <td className="colon-col">:</td>
                <td>Rekognisi Pembelajaran Lampau (RPL) Tipe A</td>
              </tr>
              <tr>
                <td className="label-col">Periode</td>
                <td className="colon-col">:</td>
                <td>{periode}</td>
              </tr>
            </tbody>
          </table>

          <div className="section-title">B. RINGKASAN HASIL REKOGNISI SKS</div>
          <p>
            Dengan ini saya menyatakan bahwa saya telah membaca, memeriksa, dan memahami draf hasil konversi
            nilai Rekognisi Pembelajaran Lampau (RPL) yang ditetapkan oleh Tim Penilai RPL{" "}
            <strong>STIMI YAPMI Makassar</strong> dengan rincian sebagai berikut:
          </p>

          <table className="table-matkul">
            <thead>
              <tr>
                <th>TRANSFER SKS</th>
                <th>PEROLEHAN SKS</th>
                <th>TOTAL SKS DIAKUI</th>
                <th>JUMLAH MATA KULIAH</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="text-center text-bold">{(finalResult as any).totalSksTransfer || 0} SKS</td>
                <td className="text-center text-bold">{(finalResult as any).totalSksPerolehan || 0} SKS</td>
                <td className="text-center text-bold" style={{ fontSize: "12pt", color: "#062b66" }}>
                  {(finalResult as any).totalSksDiakui || 0} SKS
                </td>
                <td className="text-center text-bold">{((finalResult as any).recognizedCourses || []).length} Mata Kuliah</td>
              </tr>
            </tbody>
          </table>

          <div className="section-title">C. PERNYATAAN PENERIMAAN &amp; SANGGAHAN</div>
          {isAccepted ? (
            <>
              <p>
                Berdasarkan hasil asesmen portofolio dan evaluasi tersebut, saya menyatakan{" "}
                <strong>MENERIMA HASIL</strong> dan{" "}
                {hasSanggahan ? (
                  <strong>TELAH MENYELESAIKAN PROSES SANGGAHAN</strong>
                ) : (
                  <strong>TIDAK MENGAJUKAN SANGGAHAN</strong>
                )}
                .
              </p>
              <p>
                Saya menyetujui bahwa jumlah SKS tersebut di atas adalah benar hasil evaluasi atas kompetensi
                dan pengalaman kerja saya, dan saya bersedia menyelesaikan sisa beban studi sesuai kurikulum
                yang berlaku di STIMI YAPMI Makassar.
              </p>
            </>
          ) : (
            <div className="draft-notice">
              Dokumen ini masih berstatus draf pra-persetujuan (
              <strong>{String((finalResult as any).mahasiswaDecisionStatus || "").replace(/_/g, " ")}</strong>).
              Surat pernyataan resmi berlaku setelah pemohon menekan tombol{" "}
              <strong>Terima &amp; Setujui Hasil Konversi</strong> di portal REKSA STIMI.
            </div>
          )}

          <p>
            Demikian surat pernyataan ini saya buat dengan sebenarnya dalam keadaan sadar dan tanpa paksaan
            dari pihak mana pun untuk dipergunakan dalam proses Sidang Pleno dan penerbitan SK Hasil RPL.
          </p>

          <div className="signature-container">
            <div className="signature-box">
              Makassar, {tanggal}<br />
              Yang Membuat Pernyataan,
              <div className="sig-space" />
              <strong style={{ textDecoration: "underline", textTransform: "uppercase" }}>{studentName}</strong><br />
              <span>No. Reg. {noReg}</span>
            </div>
          </div>

          <div className="doc-footer">
            Dokumen ini dibuat secara resmi melalui sistem REKSA STIMI — STIMI YAPMI Makassar
          </div>
        </div>
      </div>
    </>
  );
}

const printCss = `
:root {
  --blue-dark: #062b66;
  --gold: #c59b27;
}
html, body, body:not(.dark), .dark body, [data-mode="dark"] body {
  margin: 0 !important;
  padding: 0 !important;
  background: #334155 !important;
  background-color: #334155 !important;
  background-image: none !important;
  min-height: 100vh;
  font-family: 'Inter', system-ui, -apple-system, sans-serif;
  color: #0f172a;
  line-height: 1.55;
  font-size: 10.5pt;
  display: flex;
  justify-content: center;
}
@page { size: A4 portrait; margin: 0.75in; }
.document-container {
  background: #ffffff !important;
  width: 100%;
  max-width: 210mm;
  min-height: 297mm;
  margin: 28px auto 48px auto !important;
  padding: 0.75in;
  box-shadow: 0 10px 35px rgba(0, 0, 0, 0.35) !important;
  border-radius: 4px;
  box-sizing: border-box;
  position: relative;
  overflow: hidden;
  display: block;
}
.cover-page {
  width: 100%;
  min-height: 250mm;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  text-align: center;
  page-break-after: always;
  padding: 10mm 0;
  box-sizing: border-box;
}
.cover-logo { width: 120px; height: auto; margin-bottom: 20px; }
.cover-univ { font-size: 16pt; font-weight: bold; text-transform: uppercase; margin-bottom: 5px; letter-spacing: 1px; }
.cover-prodi { font-size: 14pt; font-weight: bold; margin-bottom: 30px; }
.cover-title-box { margin: 40px 0 60px 0; padding: 15px 30px; border-top: 3px solid #000; border-bottom: 3px solid #000; }
.cover-title { font-size: 17pt; font-weight: bold; text-transform: uppercase; margin-bottom: 10px; }
.cover-subtitle { font-size: 14pt; font-weight: bold; letter-spacing: 2px; }
.cover-identity { font-size: 13pt; margin-top: auto; margin-bottom: 60px; }
.cover-identity table { margin: 15px auto 0 auto; text-align: left; border: none !important; }
.cover-identity td { padding: 6px 15px; vertical-align: middle; border: none !important; }
.cover-footer { font-size: 12pt; font-weight: bold; text-transform: uppercase; letter-spacing: 1px; }
.title-doc {
  text-align: center;
  font-weight: 900;
  color: var(--blue-dark);
  font-size: 13.5pt;
  margin-top: 8px;
  margin-bottom: 22px;
  text-decoration: underline;
  text-transform: uppercase;
}
.section-title {
  background: linear-gradient(to right, #eaf1fb, #f5f7fb) !important;
  color: #062b66;
  font-weight: 800;
  padding: 9px 16px;
  border-left: 5px solid #062b66;
  border-bottom: 2.5px solid #c59b27;
  font-size: 11pt;
  margin-top: 22px;
  margin-bottom: 14px;
  text-transform: uppercase;
  letter-spacing: 0.8px;
  border-radius: 4px 10px 0 0;
  -webkit-print-color-adjust: exact;
  print-color-adjust: exact;
}
.content { text-align: justify; }
.table-id { width: 100%; border-collapse: collapse; margin-bottom: 14px; font-size: 10.5pt; }
.table-id td { padding: 4px 6px; vertical-align: top; }
.label-col { width: 210px; font-weight: 600; color: #334155; }
.colon-col { width: 14px; }
.table-matkul { width: 100%; border-collapse: collapse; margin: 12px 0 20px; font-size: 10pt; }
.table-matkul th, .table-matkul td { border: 1px solid #334155; padding: 8px 10px; vertical-align: middle; }
.table-matkul th {
  background-color: #eaf1fb !important;
  color: #062b66;
  text-align: center;
  font-weight: 800;
  border: 1.5px solid #334155 !important;
  -webkit-print-color-adjust: exact;
  print-color-adjust: exact;
}
.text-center { text-align: center; }
.text-bold { font-weight: bold; }
.draft-notice {
  padding: 12px 14px;
  border: 1px solid #d97706;
  background: #fffbeb;
  border-radius: 6px;
  margin: 12px 0;
  font-size: 10pt;
}
.signature-container { margin-top: 48px; display: flex; justify-content: flex-end; }
.signature-box { width: 270px; text-align: center; font-size: 10.5pt; }
.sig-space { height: 70px; }
.doc-footer {
  margin-top: 48px;
  font-size: 8.5pt;
  color: #64748b;
  text-align: center;
  font-style: italic;
  border-top: 1px solid #cbd5e1;
  padding-top: 10px;
}
@media print {
  html, body, body:not(.dark), .dark body, [data-mode="dark"] body {
    background: #ffffff !important;
    background-color: #ffffff !important;
    display: block !important;
  }
  .document-container {
    margin: 0 !important;
    padding: 0 !important;
    box-shadow: none !important;
    border-radius: 0 !important;
    max-width: none !important;
    width: auto !important;
  }
}
`;
