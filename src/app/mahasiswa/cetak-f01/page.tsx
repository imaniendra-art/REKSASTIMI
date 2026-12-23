import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { getSession } from "@/lib/session";
import { connectMongoDB } from "@/lib/mongodb";
import { ApplicantProfile } from "@/models/ApplicantProfile";
import { MataKuliah } from "@/models/MataKuliah";
import Link from "next/link";
import { DocumentPreviewBar } from "@/components/document/DocumentPreviewBar";

export async function generateMetadata() {
  const session = await getSession();
  const nama = session?.name || "Mahasiswa";
  return {
    title: `F01 - ${nama}`,
  };
}

export default async function CetakF01Page() {
  const session = await getSession();
  if (!session || session.role !== "mahasiswa") {
    redirect("/login");
  }

  await connectMongoDB();

  const [profile, matkulDocs] = await Promise.all([
    ApplicantProfile.findOne({ userId: session.id }).lean(),
    MataKuliah.find().sort({ semester: 1, kode: 1 }).lean(),
  ]);

  const identity: any = profile?.identity || {};
  const mhs = {
    nama: identity.fullName || session.name || "-",
    noReg: profile?.registrationNumber || profile?.nim || "-",
    periode: profile?.periodName || profile?.periode || "2026",
  };

  const matkul = matkulDocs.map((mk) => ({
    id: String(mk._id),
    semester: Number(mk.semester || 0),
    kode: mk.kode || "-",
    namaMatkul: mk.namaMatkul || "-",
    sks: Number(mk.sks || 0),
    isRpl: mk.isRpl !== false,
  }));

  return (
    <>
      <style>{printCss}</style>
      <DocumentPreviewBar
        code="F-01"
        title="Formulir Petunjuk & Aplikasi RPL"
        studentName={mhs.nama}
        registrationNumber={mhs.noReg}
      />

      <div className="document-container">
        <div className="cover-page">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo_stimi.png" alt="Logo STIMI" className="cover-logo" />

          <div className="cover-univ">SEKOLAH TINGGI ILMU MANAJEMEN INDONESIA YAPMI</div>
          <div className="cover-prodi">PROGRAM STUDI S1 MANAJEMEN</div>

          <div className="cover-title-box">
            <div className="cover-title">FORMULIR PETUNJUK PEMOHON (F-01)</div>
            <div className="cover-subtitle">REKOGNISI PEMBELAJARAN LAMPAU</div>
          </div>

          <div className="cover-identity">
            <div><strong>Pemohon:</strong></div>
            <table>
              <tbody>
                <tr>
                  <td>Nama Lengkap</td>
                  <td>:</td>
                  <td style={{ fontWeight: "bold", textTransform: "uppercase", fontSize: "14pt" }}>{mhs.nama}</td>
                </tr>
                <tr>
                  <td>Nomor Registrasi (No. Reg)</td>
                  <td>:</td>
                  <td style={{ fontWeight: "bold", fontSize: "14pt" }}>{mhs.noReg}</td>
                </tr>
              </tbody>
            </table>
          </div>

          <div className="cover-footer">
            MAKASSAR<br />
            {mhs.periode.toUpperCase()}
          </div>
        </div>

        <div className="title-doc">PETUNJUK BAGI PEMOHON (F-01)</div>
        <div className="content">
          <div className="section-title">A. PENDAHULUAN</div>
          <p>
            Rekognisi Pembelajaran Lampau (RPL) adalah pengakuan atas capaian pembelajaran seseorang yang
            diperoleh dari pendidikan formal sebelumnya, pendidikan nonformal, informal, dan/atau pengalaman kerja
            sebagai dasar untuk melanjutkan pendidikan formal dan untuk melakukan penyetaraan dengan kualifikasi
            tertentu. Penyelenggaraan RPL berpedoman pada peraturan pendidikan tinggi tentang Rekognisi
            Pembelajaran Lampau yang berlaku serta peraturan akademik dan pedoman penyelenggaraan RPL yang
            ditetapkan oleh <strong>STIMI YAPMI Makassar</strong>. Bagi masyarakat lulusan SMA/SMK/MA atau
            sederajat, maupun yang pernah menempuh kuliah namun terputus, RPL Tipe A memberikan kesempatan untuk
            mendapatkan pengakuan atas pengalaman kerja mandiri, di perusahaan, maupun lembaga pemerintahan sebagai
            kredit akademik.
          </p>
          <p>
            Melalui skema RPL Tipe A pada <strong>Program Studi S1 Manajemen STIMI YAPMI Makassar</strong>,
            kompetensi pemohon disetarakan dengan capaian pembelajaran mata kuliah melalui mekanisme{" "}
            <strong>Transfer SKS</strong> dan/atau <strong>Perolehan SKS</strong> berdasarkan asesmen portofolio
            yang sahih, otentik, terkini, dan memadai (VATM). Pengakuan kredit akademik diberikan paling banyak{" "}
            <strong>70% dari total beban studi program studi</strong> (tidak termasuk Tugas Akhir/Skripsi yang tetap
            wajib ditempuh secara reguler), dan hasilnya dilaporkan secara resmi ke sistem{" "}
            <strong>SIERRA Kemdiktisaintek</strong> serta <strong>PDDIKTI</strong>.
          </p>
          <p>
            Untuk mendukung penyelenggaraan RPL yang transparan, terstruktur, dan akuntabel,{" "}
            <strong>STIMI YAPMI Makassar</strong> menghadirkan{" "}
            <strong>REKSA STIMI (Rekognisi, Evaluasi, dan Konversi Akademik — Sistem Informasi RPL STIMI)</strong>{" "}
            sebagai portal layanan digital terpadu. Melalui sistem REKSA STIMI, seluruh alur RPL dijalankan secara
            daring mulai dari pendaftaran akun, verifikasi pembayaran dan berkas administrasi, pengisian biodata serta
            daftar riwayat hidup (F-07), pemilihan mata kuliah konversi (F-02), pembelajaran dan uji kompetensi
            mandiri, penyusunan evaluasi diri beserta unggah portofolio bukti VATM (F-03), hingga asesmen tim
            penilai, penetapan konversi SKS oleh pimpinan akademik, serta penerbitan dokumen legal RPL yang
            terintegrasi untuk pelaporan ke <strong>SIERRA Kemdiktisaintek</strong> dan <strong>PDDIKTI</strong>.
          </p>
          <p>
            Dokumen Petunjuk Pemohon (F-01) ini merincikan tata cara pengajuan pada portal REKSA STIMI, daftar mata
            kuliah kurikulum, Capaian Pembelajaran Lulusan (CPL), skema pengakuan hasil asesmen, serta jumlah SKS
            yang dapat diajukan maupun yang harus ditempuh untuk menyelesaikan pendidikan.
          </p>

          <div className="section-title">B. TATA CARA PENGAJUAN PADA SISTEM REKSA STIMI</div>
          <p>
            Seluruh proses pengajuan RPL di STIMI YAPMI Makassar dilaksanakan secara daring dan berjenjang melalui portal{" "}
            <strong>REKSA STIMI (Rekognisi, Evaluasi, dan Konversi Akademik)</strong>. Setiap tahap akan terbuka
            secara berurutan setelah langkah sebelumnya selesai dilengkapi atau diverifikasi:
          </p>
          <ol className="list-petunjuk">
            <li><strong>Registrasi Akun, Pembayaran &amp; Berkas Legalitas:</strong> Buat akun REKSA STIMI, lakukan pembayaran pendaftaran sesuai tarif resmi, lalu unggah bukti transfer bersama 4 berkas utama (KTP, Kartu Keluarga, Akta Kelahiran, dan Ijazah SMA/SMK/sederajat atau transkrip terakhir) untuk diverifikasi Bagian Keuangan.</li>
            <li><strong>Biodata PDDIKTI &amp; CV Riwayat Hidup (F-07):</strong> Setelah pembayaran diterima, lengkapi biodata resmi sesuai standar Neo Feeder PDDIKTI beserta dokumen pendukung pada menu Biodata, lalu isi Curriculum Vitae (F-07) meliputi pendidikan formal, riwayat kerja, pelatihan, seminar, prestasi, dan organisasi.</li>
            <li><strong>Persetujuan F-01 &amp; Pemilihan Mata Kuliah (F-02):</strong> Pelajari dan setujui Formulir Petunjuk Pemohon (F-01), lalu pilih mata kuliah S1 Manajemen yang diajukan untuk konversi (Transfer SKS atau Perolehan SKS) melalui Formulir Aplikasi RPL (F-02).</li>
            <li><strong>Pembelajaran LMS &amp; Tes Kompetensi Mandiri:</strong> Ikuti pembelajaran ulang melalui modul LMS dan selesaikan uji kemampuan pada setiap klaster mata kuliah yang diajukan. Kelulusan tes akan menghasilkan sertifikat kompetensi sebagai bukti tambahan yang mendukung dan membantu meningkatkan nilai maupun poin SKS yang diakui pada tahap portofolio F-03.</li>
            <li><strong>Evaluasi Diri &amp; Unggah Portofolio (F-03):</strong> Isi penilaian diri terhadap setiap Capaian Pembelajaran Mata Kuliah (CPMK) pada Formulir Evaluasi Diri (F-03) dan lampirkan bukti pendukung yang memenuhi prinsip VATM (Valid/Sahih, Asli/Otentik, Terkini, dan Memadai) seperti sertifikat, surat tugas, SK, atau dokumen kerja.</li>
            <li><strong>Asesmen Penilai, Konfirmasi Hasil &amp; Registrasi:</strong> Tim penilai memverifikasi portofolio serta melakukan asesmen (dan wawancara bila diperlukan). Setelah draf konversi SKS terbit, pemohon meninjau dan mengonfirmasi hasil (atau mengajukan sanggahan resmi bila ada keberatan) hingga penetapan SK Hasil RPL dan registrasi perkuliahan untuk sisa SKS.</li>
          </ol>

          <div className="section-title">C. DAFTAR MATA KULIAH PROGRAM STUDI S1 MANAJEMEN</div>
          <p>Berikut adalah daftar mata kuliah pada kurikulum S1 Manajemen. Mata kuliah dengan tanda centang (✔) pada kolom status RPL dapat diajukan untuk proses rekognisi:</p>

          <table className="table-matkul">
            <thead>
              <tr>
                <th style={{ width: "5%" }}>NO</th>
                <th style={{ width: "15%" }}>KODE</th>
                <th style={{ width: "50%" }}>NAMA MATA KULIAH</th>
                <th style={{ width: "5%" }}>SKS</th>
                <th style={{ width: "12%" }}>RPL</th>
                <th style={{ width: "13%" }}>TIDAK</th>
              </tr>
            </thead>
            <tbody>
              {renderRows(matkul)}
            </tbody>
          </table>

          <div className="section-title">D. TAHAPAN UTAMA PENDAFTARAN RPL</div>
          <p>
            STIMI YAPMI Makassar menyelenggarakan pendaftaran RPL melalui sistem <strong>REKSA STIMI</strong> agar
            setiap tahapan berjalan transparan, terukur, dan akuntabel. Secara garis besar, alur pendaftaran hingga
            perkuliahan terdiri atas lima tahapan utama berikut:
          </p>
          <ol className="list-petunjuk">
            <li><strong>Konsultasi &amp; Pendaftaran:</strong> Konsultasi awal dengan pengelola RPL untuk memetakan latar belakang pendidikan maupun pengalaman kerja, dilanjutkan dengan pembuatan akun dan registrasi pada portal REKSA STIMI.</li>
            <li><strong>Penyusunan Portofolio:</strong> Menyiapkan dan mengunggah bukti pengetahuan, keterampilan, serta sertifikat pendukung (termasuk sertifikat dari modul LMS) yang relevan dengan mata kuliah pilihan.</li>
            <li><strong>Asesmen &amp; Wawancara:</strong> Pemeriksaan keabsahan serta kecukupan dokumen portofolio oleh tim penilai/asesor, disertai wawancara atau uji klarifikasi apabila diperlukan.</li>
            <li><strong>Penetapan Hasil:</strong> Pemimpin akademik dan panitia pleno menetapkan daftar mata kuliah serta jumlah SKS yang diakui berdasarkan rekomendasi hasil asesmen.</li>
            <li><strong>Registrasi Kuliah:</strong> Mahasiswa melakukan registrasi akademik untuk menempuh perkuliahan reguler pada sisa mata kuliah dan Tugas Akhir/Skripsi yang belum atau tidak dapat direkognisi.</li>
          </ol>

          <div className="section-title">E. PENGAKUAN HASIL ASESMEN</div>
          <p>
            Sesuai ketentuan penyelenggaraan RPL Tipe A yang berlaku serta pedoman akademik{" "}
            <strong>STIMI YAPMI Makassar</strong>, pengakuan hasil asesmen
            diberikan melalui skema <strong>Transfer SKS</strong> (rekognisi parsial pendidikan formal di perguruan
            tinggi terakreditasi sebelumnya melalui asesmen ekivalensi transkrip dan silabus/CPMK) dan/atau{" "}
            <strong>Perolehan SKS</strong> (rekognisi capaian pembelajaran dari pendidikan nonformal, informal, atau
            pengalaman kerja melalui asesmen portofolio VATM dan sertifikat kompetensi termasuk sertifikat LMS).
            Total pengakuan paling banyak <strong>70% dari beban studi program studi</strong> (tidak termasuk Tugas
            Akhir/Skripsi), dan mata kuliah yang telah direkognisi tidak perlu ditempuh kembali.
          </p>

          <div className="diagram-container" style={{ padding: "12px", background: "#ffffff" }}>
            <img
              src="/images/skema-rekognisi-rpl-reksa.jpg"
              alt="Skema Rekognisi Capaian Pembelajaran RPL Tipe A: Transfer SKS dan Perolehan SKS — STIMI YAPMI Makassar"
              style={{ width: "100%", height: "auto", display: "block", borderRadius: "6px" }}
            />
            <div className="diagram-caption">Gambar 1: Skema rekognisi capaian pembelajaran (Transfer SKS &amp; Perolehan SKS)</div>
          </div>

          <div className="section-title">F. PERSYARATAN CALON MAHASISWA</div>
          <p>
            Sesuai ketentuan penyelenggaraan RPL Tipe A dan pedoman akademik{" "}
            <strong>STIMI YAPMI Makassar</strong>, calon mahasiswa Program Studi S1 Manajemen wajib memenuhi
            persyaratan berikut:
          </p>
          <ol className="list-petunjuk">
            <li>Lulusan SMA/SMK/MA atau sederajat, dan/atau pernah menempuh pendidikan tinggi jenjang Diploma/Sarjana namun belum selesai (pindahan atau putus studi dari perguruan tinggi terakreditasi lain).</li>
            <li>Memiliki pengalaman kerja, pendidikan nonformal, dan/atau pendidikan informal yang relevan dengan Capaian Pembelajaran (CP) Program Studi S1 Manajemen.</li>
            <li>Memiliki bukti pendukung yang sahih, otentik, terkini, dan memadai (VATM) seperti ijazah/transkrip akademik, sertifikat pelatihan/kompetensi (termasuk sertifikat modul LMS), surat keterangan kerja, SK penugasan, atau portofolio hasil karya.</li>
            <li>Melengkapi dokumen administrasi (KTP, Kartu Keluarga, Akta Kelahiran, dan Ijazah) pada portal REKSA STIMI serta memenuhi ketentuan Panitia PMB STIMI YAPMI Makassar.</li>
          </ol>

          <div className="section-title">G. PENDAFTARAN KULIAH DAN KETENTUAN BIAYA</div>
          <p>
            Setelah seluruh proses asesmen selesai, draf hasil konversi SKS disepakati (atau diselesaikan melalui
            mekanisme sanggahan), dan SK Hasil RPL ditetapkan oleh pimpinan akademik, pemohon melanjutkan tahap{" "}
            <strong>registrasi resmi sebagai mahasiswa aktif</strong> STIMI YAPMI Makassar untuk menempuh sisa SKS
            yang belum direkognisi serta Tugas Akhir/Skripsi melalui perkuliahan reguler.
          </p>
          <p>
            Seluruh komponen biaya — meliputi biaya pendaftaran dan asesmen RPL, biaya konversi SKS, hingga biaya
            perkuliahan sisa SKS — mengikuti ketetapan resmi{" "}
            <strong>Wakil Ketua II (WK II) Bagian Keuangan STIMI YAPMI Makassar</strong> sesuai tarif pada periode
            akademik berjalan yang ditampilkan pada menu Administrasi Keuangan portal REKSA STIMI. Pembayaran wajib
            disetorkan ke rekening resmi institusi dan diunggah buktinya pada portal untuk diverifikasi oleh Bagian
            Keuangan sehingga mahasiswa memperoleh kuitansi resmi sebagai dasar aktivasi perkuliahan serta pelaporan
            akademik ke <strong>SIERRA Kemdiktisaintek</strong> dan <strong>PDDIKTI</strong>.
          </p>

          <div className="section-title">H. ALUR TAHAPAN PROSES RPL</div>
          <p>
            Infografis berikut merangkum keseluruhan alur proses RPL Tipe A melalui portal <strong>REKSA STIMI</strong>
            dari tahap persiapan pemohon hingga registrasi kuliah sisa SKS dan pelaporan akademik:
          </p>
          <div className="diagram-container" style={{ padding: "12px", background: "#ffffff" }}>
            <img
              src="/images/alur-proses-rpl-reksa.jpg"
              alt="Infografis Alur Tahapan Proses RPL REKSA STIMI YAPMI Makassar"
              style={{ width: "100%", height: "auto", display: "block", borderRadius: "6px" }}
            />
            <div className="diagram-caption">Gambar 2: Infografis Alur Tahapan Proses RPL REKSA STIMI YAPMI Makassar</div>
          </div>

          <div style={{ marginTop: "80px", fontSize: "8.5pt", color: "#94a3b8", textAlign: "center", fontStyle: "italic", borderTop: "1px solid #e2e8f0", paddingTop: "10px" }}>
            Dokumen ini dibuat dan dicetak secara otomatis melalui sistem REKSA STIMI YAPMI Makassar
          </div>
        </div>
      </div>
    </>
  );
}

function renderRows(matkul: Array<{ id: string; semester: number; kode: string; namaMatkul: string; sks: number; isRpl: boolean }>) {
  let lastSemester: number | null = null;
  let number = 1;
  const rows: ReactNode[] = [];

  matkul.forEach((mk) => {
    if (mk.semester !== lastSemester) {
      rows.push(
        <tr key={`semester-${mk.semester}`}>
          <td colSpan={6} className="row-grup">SEMESTER {mk.semester || "-"}</td>
        </tr>
      );
      lastSemester = mk.semester;
    }

    rows.push(
      <tr key={mk.id}>
        <td className="text-center">{number}</td>
        <td className="text-center">{mk.kode}</td>
        <td>{mk.namaMatkul}</td>
        <td className="text-center text-bold">{mk.sks}</td>
        <td className="text-center checkmark">{mk.isRpl ? "✔" : ""}</td>
        <td className="text-center checkmark">{mk.isRpl ? "" : "✖"}</td>
      </tr>
    );
    number += 1;
  });

  return rows;
}

const printCss = `
:root {
  --blue-header: #eaf1fb;
  --blue-dark: #062b66;
  --gold-accent: #c59b27;
  --slate-border: #e2e8f0;
  --ghost-white: #f8fafc;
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
  line-height: 1.5;
  font-size: 10.5pt;
  display: flex;
  justify-content: center;
}

@page {
  size: A4 portrait;
  margin: 0.75in;
}

.document-container {
  background: #ffffff !important;
  background-color: #ffffff !important;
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

/* Cover CSS */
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

.cover-logo {
  width: 120px;
  height: auto;
  margin-bottom: 20px;
}

.cover-univ {
  font-size: 16pt;
  font-weight: bold;
  text-transform: uppercase;
  margin-bottom: 5px;
  letter-spacing: 1px;
}

.cover-prodi {
  font-size: 14pt;
  font-weight: bold;
  margin-bottom: 30px;
}

.cover-title-box {
  margin: 40px 0 60px 0;
  padding: 15px 30px;
  border-top: 3px solid #000;
  border-bottom: 3px solid #000;
}

.cover-title {
  font-size: 18pt;
  font-weight: bold;
  text-transform: uppercase;
  margin-bottom: 10px;
}

.cover-subtitle {
  font-size: 14pt;
  font-weight: bold;
  letter-spacing: 2px;
}

.cover-identity {
  font-size: 13pt;
  margin-top: auto;
  margin-bottom: 60px;
}

.cover-identity table {
  margin: 15px auto 0 auto;
  text-align: left;
  border: none !important;
}

.cover-identity td {
  padding: 6px 15px;
  vertical-align: middle;
  border: none !important;
}

.cover-footer {
  font-size: 12pt;
  font-weight: bold;
  text-transform: uppercase;
  letter-spacing: 1px;
}

/* Document CSS */
.title-doc {
  text-align: center;
  font-weight: 900;
  color: var(--blue-dark);
  font-size: 14pt;
  margin-top: 10px;
  margin-bottom: 25px;
  text-decoration: underline;
  text-transform: uppercase;
}

.content-wrapper {
  padding: 0;
}

.section-title {
  background: linear-gradient(to right, #eaf1fb, #f5f7fb) !important;
  color: #062b66;
  font-weight: 800;
  padding: 10px 18px;
  border-left: 5px solid #062b66;
  border-bottom: 2.5px solid #c59b27;
  font-size: 11.5pt;
  margin-top: 30px;
  margin-bottom: 15px;
  text-transform: uppercase;
  letter-spacing: 1px;
  display: block;
  border-radius: 4px 10px 0 0;
  -webkit-print-color-adjust: exact;
  print-color-adjust: exact;
}

.section-title::after {
  content: "";
  display: block;
  height: 1px;
  background: rgba(6, 43, 102, 0.16);
  margin-top: 4px;
}

.content {
  text-align: justify;
}

.list-petunjuk {
  padding-left: 16px;
  margin-left: 0;
  margin-bottom: 15px;
  list-style-type: decimal;
}

.list-petunjuk li {
  margin-bottom: 5px;
}

.table-matkul {
  width: 100%;
  border-collapse: collapse;
  margin-top: 10px;
  margin-bottom: 20px;
  font-size: 9pt;
}

.table-matkul th,
.table-matkul td {
  border: 1px solid #334155;
  padding: 4px 8px;
  vertical-align: middle;
}

.table-matkul th {
  background-color: #eaf1fb !important;
  color: #062b66;
  text-align: center;
  font-weight: 800;
  border: 1.5px solid #334155 !important;
  -webkit-print-color-adjust: exact;
  print-color-adjust: exact;
}

.row-grup {
  background-color: #f1f5f9 !important;
  color: var(--blue-dark);
  font-weight: 800;
  text-align: center;
  letter-spacing: 1px;
  -webkit-print-color-adjust: exact;
  print-color-adjust: exact;
}

.text-center { text-align: center; }
.text-bold { font-weight: bold; }

.checkmark {
  font-family: Arial, sans-serif;
  font-weight: bold;
  font-size: 11pt;
  color: #15803d;
}

.diagram-container {
  width: 100%;
  margin: 20px 0;
  padding: 20px;
  border: 1px solid #e2e8f0;
  background-color: #fcfdfe;
  text-align: center;
  font-size: 8.5pt;
  page-break-inside: avoid;
  box-sizing: border-box;
  border-radius: 8px;
}

.d-flex-center {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 15px;
}

.d-box {
  border: 1.5px solid #475569;
  padding: 8px 12px;
  background: white;
  border-radius: 4px;
  font-weight: bold;
  line-height: 1.3;
  min-width: 120px;
}

.d-box-wide {
  min-width: 200px;
  max-width: 350px;
  margin: 0 auto;
}

.d-arrow {
  font-size: 16pt;
  margin: 5px 0;
  font-weight: bold;
  color: #64748b;
}

.d-box-highlight {
  background: var(--blue-dark) !important;
  color: white !important;
  border: none;
  -webkit-print-color-adjust: exact;
  print-color-adjust: exact;
}

.d-box-success {
  border-color: #15803d;
  background-color: #dcfce7 !important;
  color: #15803d;
  -webkit-print-color-adjust: exact;
  print-color-adjust: exact;
}

.diagram-caption {
  font-size: 8.5pt;
  font-style: italic;
  margin-top: 15px;
  color: #64748b;
}

/* Controls */
.print-controls {
  position: fixed;
  top: 20px;
  right: 20px;
  z-index: 9999;
  display: flex;
  gap: 12px;
  background: rgba(255, 255, 255, 0.9);
  padding: 12px 20px;
  border-radius: 50px;
  border: 1px solid rgba(255, 255, 255, 0.3);
}

.btn-print-action {
  border-radius: 50px;
  padding: 10px 24px;
  font-weight: 700;
  text-transform: uppercase;
  font-size: 0.9rem;
  line-height: 1 !important;
  display: flex;
  align-items: center;
  transition: all 0.3s ease;
  border: none;
  cursor: pointer;
  text-decoration: none;
}

.btn-primary { background: #2563eb !important; color: white !important; }
.btn-secondary { background: #64748b !important; color: white !important; }

@media print {
  html, body, body:not(.dark), .dark body, [data-mode="dark"] body {
    background: #ffffff !important;
    background-color: #ffffff !important;
    background-image: none !important;
  }
  .document-container {
    background: #ffffff !important;
    box-shadow: none !important;
    width: 100% !important;
    max-width: none !important;
    margin: 0 !important;
    padding: 0 !important;
    border: none !important;
    border-radius: 0 !important;
  }
  .no-print { display: none !important; }
}
`;
