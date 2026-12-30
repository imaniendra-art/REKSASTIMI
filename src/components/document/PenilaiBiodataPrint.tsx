import { DocumentPreviewBar } from "@/components/document/DocumentPreviewBar";

export type PenilaiBiodataPrintProps = {
  formCode: "F-04" | "F-05";
  user: {
    name?: string | null;
    email?: string | null;
  };
  profile: any;
  periode?: string;
};

export function PenilaiBiodataPrint({
  formCode,
  user,
  profile,
  periode = "2026",
}: PenilaiBiodataPrintProps) {
  const isPraktisi = formCode === "F-05";
  const nama = profile?.namaLengkap || user?.name || "-";
  const nidn = profile?.nidn || profile?.nik || "-";
  const tanggalLahir = profile?.tanggalLahir
    ? new Date(profile.tanggalLahir).toLocaleDateString("id-ID", {
        day: "numeric",
        month: "long",
        year: "numeric",
      })
    : "-";
  const ttl = [profile?.tempatLahir, tanggalLahir !== "-" ? tanggalLahir : ""].filter(Boolean).join(", ") || "-";
  const today = new Date().toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  const eduRows = (["s1", "s2", "s3"] as const)
    .map((jenjang) => {
      const row = profile?.riwayatPendidikan?.[jenjang];
      if (!row?.kampus && !row?.prodi && !row?.tahunLulus) return null;
      return { jenjang: jenjang.toUpperCase(), ...row };
    })
    .filter(Boolean) as Array<{ jenjang: string; kampus?: string; tahunLulus?: string; prodi?: string }>;

  const mengajarRows = Array.isArray(profile?.pengalamanMengajar)
    ? profile.pengalamanMengajar.filter((r: any) => r?.mataKuliah || r?.institusi)
    : [];
  const industriRows = Array.isArray(profile?.pengalamanIndustri)
    ? profile.pengalamanIndustri.filter((r: any) => r?.perusahaan || r?.posisi)
    : [];
  const sertifikasiRows = Array.isArray(profile?.sertifikasiProfesi)
    ? profile.sertifikasiProfesi.filter((r: any) => r?.namaSertifikat || r?.lembaga)
    : [];

  return (
    <>
      <style>{printCss}</style>
      <DocumentPreviewBar
        code={formCode}
        title={isPraktisi ? "Formulir Biodata Penilai Praktisi (F-05)" : "Formulir Biodata Penilai Akademisi (F-04)"}
        studentName={nama}
        registrationNumber={nidn}
      />

      <div className="document-container">
        {/* Sampul Resmi (Identik F-01 / F-02 / F-03 / F-07) */}
        <div className="cover-page">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo_stimi.png" alt="Logo STIMI" className="cover-logo" />

          <div className="cover-univ">SEKOLAH TINGGI ILMU MANAJEMEN INDONESIA YAPMI</div>
          <div className="cover-prodi">PROGRAM STUDI S1 MANAJEMEN</div>

          <div className="cover-title-box">
            <div className="cover-title">
              {isPraktisi ? "BIODATA PENILAI PRAKTISI (F-05)" : "BIODATA PENILAI AKADEMISI (F-04)"}
            </div>
            <div className="cover-subtitle">REKOGNISI PEMBELAJARAN LAMPAU</div>
          </div>

          <div className="cover-identity">
            <div><strong>TIM PENILAI:</strong></div>
            <table>
              <tbody>
                <tr>
                  <td>Nama Lengkap</td>
                  <td>:</td>
                  <td style={{ fontWeight: "bold", textTransform: "uppercase", fontSize: "14pt" }}>{nama}</td>
                </tr>
                <tr>
                  <td>{isPraktisi ? "NIK / No. Induk" : "NIDN / NIP"}</td>
                  <td>:</td>
                  <td style={{ fontWeight: "bold", fontSize: "14pt" }}>{nidn}</td>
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
          {isPraktisi
            ? "FORMULIR BIODATA PENILAI PRAKTISI / INDUSTRI (FORM 5 / F05)"
            : "FORMULIR BIODATA PENILAI AKADEMISI (FORM 4 / F04)"}
        </div>

        <div className="content">
          <div className="section-title">A. IDENTITAS PRIBADI</div>
          <table className="table-id">
            <tbody>
              <tr><td className="label-col">1. Nama Lengkap &amp; Gelar</td><td className="colon-col">:</td><td className="text-bold">{nama}</td></tr>
              <tr><td className="label-col">2. Jenis Penilai</td><td className="colon-col">:</td><td>{profile?.jenisPenilai || (isPraktisi ? "Praktisi" : "Akademisi")}</td></tr>
              <tr><td className="label-col">3. Jenis Kelamin</td><td className="colon-col">:</td><td>{profile?.jenisKelamin || "-"}</td></tr>
              <tr><td className="label-col">4. {isPraktisi ? "NIK / NIP" : "NIDN / NIP"}</td><td className="colon-col">:</td><td className="text-bold">{nidn}</td></tr>
              {!isPraktisi && (
                <>
                  <tr><td className="label-col">5. Pangkat / Golongan</td><td className="colon-col">:</td><td>{profile?.pangkatGolongan || "-"}</td></tr>
                  <tr><td className="label-col">6. Jabatan Fungsional</td><td className="colon-col">:</td><td>{profile?.jabatanFungsional || "-"}</td></tr>
                </>
              )}
              <tr><td className="label-col">{isPraktisi ? "5." : "7."} Tempat, Tanggal Lahir</td><td className="colon-col">:</td><td>{ttl}</td></tr>
              <tr><td className="label-col">{isPraktisi ? "6." : "8."} E-mail</td><td className="colon-col">:</td><td>{profile?.email || user?.email || "-"}</td></tr>
              <tr><td className="label-col">{isPraktisi ? "7." : "9."} Nomor Telepon / HP</td><td className="colon-col">:</td><td>{profile?.noHp || "-"}</td></tr>
              {isPraktisi ? (
                <>
                  <tr><td className="label-col">8. Pekerjaan / Jabatan</td><td className="colon-col">:</td><td>{profile?.pekerjaan || profile?.jabatan || "-"}</td></tr>
                  <tr><td className="label-col">9. Instansi / Perusahaan</td><td className="colon-col">:</td><td>{profile?.instansiKerja || profile?.instansi || "-"}</td></tr>
                  <tr><td className="label-col">10. Telepon Kantor</td><td className="colon-col">:</td><td>{profile?.telpKantor || "-"}</td></tr>
                </>
              ) : (
                <>
                  <tr><td className="label-col">10. Perguruan Tinggi</td><td className="colon-col">:</td><td>{profile?.namaPT || profile?.instansi || "STIMI YAPMI Makassar"}</td></tr>
                  <tr><td className="label-col">11. Alamat Perguruan Tinggi</td><td className="colon-col">:</td><td>{profile?.alamatPT || "-"}</td></tr>
                </>
              )}
              <tr><td className="label-col">Alamat Rumah</td><td className="colon-col">:</td><td>{profile?.alamatRumah || "-"}</td></tr>
              <tr><td className="label-col">Pendidikan Terakhir</td><td className="colon-col">:</td><td>{profile?.pendidikanTerakhir || "-"}</td></tr>
              <tr><td className="label-col">Bidang Keilmuan / Keahlian</td><td className="colon-col">:</td><td>{profile?.prodiKeilmuan || profile?.bidangKeahlianKerja || profile?.bidangKeahlian || "-"}</td></tr>
            </tbody>
          </table>

          <div className="section-title">B. RIWAYAT PENDIDIKAN FORMAL</div>
          <table className="table-matkul">
            <thead>
              <tr>
                <th style={{ width: "8%" }}>NO</th>
                <th style={{ width: "14%" }}>JENJANG</th>
                <th>PERGURUAN TINGGI</th>
                <th style={{ width: "14%" }}>THN LULUS</th>
                <th>BIDANG ILMU / PRODI</th>
              </tr>
            </thead>
            <tbody>
              {eduRows.length > 0 ? (
                eduRows.map((row, idx) => (
                  <tr key={row.jenjang}>
                    <td className="text-center">{idx + 1}</td>
                    <td className="text-center text-bold">{row.jenjang}</td>
                    <td>{row.kampus || "-"}</td>
                    <td className="text-center">{row.tahunLulus || "-"}</td>
                    <td>{row.prodi || "-"}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={5} className="text-center" style={{ color: "#64748b", fontStyle: "italic" }}>
                    Data riwayat pendidikan belum dilengkapi.
                  </td>
                </tr>
              )}
            </tbody>
          </table>

          {!isPraktisi ? (
            <>
              <div className="section-title">C. PENGALAMAN MENGAJAR / ASESMEN</div>
              <table className="table-matkul">
                <thead>
                  <tr>
                    <th style={{ width: "8%" }}>NO</th>
                    <th>MATA KULIAH / BIDANG</th>
                    <th>INSTITUSI</th>
                    <th style={{ width: "16%" }}>TAHUN</th>
                  </tr>
                </thead>
                <tbody>
                  {mengajarRows.length > 0 ? (
                    mengajarRows.map((row: any, idx: number) => (
                      <tr key={idx}>
                        <td className="text-center">{idx + 1}</td>
                        <td>{row.mataKuliah || "-"}</td>
                        <td>{row.institusi || "-"}</td>
                        <td className="text-center">{row.tahun || "-"}</td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={4} className="text-center" style={{ color: "#64748b", fontStyle: "italic" }}>
                        Data pengalaman mengajar belum dilengkapi.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </>
          ) : (
            <>
              <div className="section-title">C. PENGALAMAN INDUSTRI &amp; PEKERJAAN</div>
              <table className="table-matkul">
                <thead>
                  <tr>
                    <th style={{ width: "8%" }}>NO</th>
                    <th>PERUSAHAAN / INSTANSI</th>
                    <th>POSISI / JABATAN</th>
                    <th style={{ width: "18%" }}>TAHUN</th>
                  </tr>
                </thead>
                <tbody>
                  {industriRows.length > 0 ? (
                    industriRows.map((row: any, idx: number) => (
                      <tr key={idx}>
                        <td className="text-center">{idx + 1}</td>
                        <td>{row.perusahaan || "-"}</td>
                        <td>{row.posisi || "-"}</td>
                        <td className="text-center">{row.tahun || "-"}</td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={4} className="text-center" style={{ color: "#64748b", fontStyle: "italic" }}>
                        Data pengalaman industri belum dilengkapi.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>

              <div className="section-title">D. SERTIFIKASI PROFESI</div>
              <table className="table-matkul">
                <thead>
                  <tr>
                    <th style={{ width: "8%" }}>NO</th>
                    <th>NAMA SERTIFIKASI</th>
                    <th>LEMBAGA PENERBIT</th>
                    <th style={{ width: "14%" }}>TAHUN</th>
                  </tr>
                </thead>
                <tbody>
                  {sertifikasiRows.length > 0 ? (
                    sertifikasiRows.map((row: any, idx: number) => (
                      <tr key={idx}>
                        <td className="text-center">{idx + 1}</td>
                        <td>{row.namaSertifikat || "-"}</td>
                        <td>{row.lembaga || "-"}</td>
                        <td className="text-center">{row.tahun || "-"}</td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={4} className="text-center" style={{ color: "#64748b", fontStyle: "italic" }}>
                        Data sertifikasi profesi belum dilengkapi.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </>
          )}

          <div className="section-title">{isPraktisi ? "E." : "D."} ASOSIASI PROFESI &amp; KEAHLIAN</div>
          <table className="table-id">
            <tbody>
              <tr><td className="label-col">Bidang Keahlian Spesifik</td><td className="colon-col">:</td><td>{profile?.bidangKeahlianKerja || profile?.bidangKeahlian || "-"}</td></tr>
              <tr><td className="label-col">Nama Asosiasi</td><td className="colon-col">:</td><td>{profile?.namaAsosiasi || "-"}</td></tr>
              <tr><td className="label-col">Nomor Anggota</td><td className="colon-col">:</td><td>{profile?.noAnggotaAsosiasi || "-"}</td></tr>
              <tr><td className="label-col">Jabatan dalam Asosiasi</td><td className="colon-col">:</td><td>{profile?.jabatanAsosiasi || "-"}</td></tr>
              <tr><td className="label-col">Alamat Asosiasi</td><td className="colon-col">:</td><td>{profile?.alamatAsosiasi || "-"}</td></tr>
              <tr><td className="label-col">Telp / Fax Asosiasi</td><td className="colon-col">:</td><td>{profile?.telpFaxAsosiasi || "-"}</td></tr>
            </tbody>
          </table>

          <div className="signature-container">
            <div className="signature-box">
              Makassar, {today}<br />
              {isPraktisi ? "Penilai Praktisi / Industri," : "Penilai Akademisi,"}
              <div className="sig-space">
                {profile?.scanTtdUrl && (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img src={profile.scanTtdUrl} alt="Tanda Tangan" style={{ maxHeight: 64, maxWidth: 180, objectFit: "contain" }} />
                )}
              </div>
              <strong style={{ textDecoration: "underline", textTransform: "uppercase" }}>{nama}</strong><br />
              <span>{isPraktisi ? "NIK/No. Induk" : "NIDN"}: {nidn}</span>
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
:root { --blue-dark: #062b66; --gold: #c59b27; }
html, body, body:not(.dark), .dark body, [data-mode="dark"] body {
  margin: 0 !important;
  padding: 0 !important;
  background: #334155 !important;
  background-color: #334155 !important;
  background-image: none !important;
  min-height: 100vh;
  font-family: 'Inter', system-ui, -apple-system, sans-serif;
  color: #0f172a;
  line-height: 1.5;
  font-size: 10pt;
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
  font-size: 13pt;
  margin-top: 8px;
  margin-bottom: 20px;
  text-decoration: underline;
  text-transform: uppercase;
}
.section-title {
  background: linear-gradient(to right, #eaf1fb, #f5f7fb) !important;
  color: #062b66;
  font-weight: 800;
  padding: 8px 16px;
  border-left: 5px solid #062b66;
  border-bottom: 2.5px solid #c59b27;
  font-size: 10.5pt;
  margin-top: 20px;
  margin-bottom: 12px;
  text-transform: uppercase;
  letter-spacing: 0.8px;
  border-radius: 4px 10px 0 0;
  -webkit-print-color-adjust: exact;
  print-color-adjust: exact;
}
.table-id { width: 100%; border-collapse: collapse; margin-bottom: 10px; font-size: 9.8pt; }
.table-id td { padding: 4px 6px; vertical-align: top; }
.label-col { width: 215px; font-weight: 600; color: #334155; }
.colon-col { width: 14px; }
.table-matkul { width: 100%; border-collapse: collapse; margin: 8px 0 14px; font-size: 9.2pt; }
.table-matkul th, .table-matkul td { border: 1px solid #334155; padding: 6px 8px; vertical-align: middle; }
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
.signature-container { margin-top: 38px; display: flex; justify-content: flex-end; }
.signature-box { width: 260px; text-align: center; font-size: 10pt; }
.sig-space { height: 70px; display: flex; align-items: center; justify-content: center; }
.doc-footer {
  margin-top: 36px;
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
