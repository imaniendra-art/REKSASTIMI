import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { connectMongoDB } from "@/lib/mongodb";
import { getOrCreateApplicantProfile } from "@/lib/applicant-profile";
import { MataKuliah } from "@/models/MataKuliah";
import { PageHero } from "@/components/dashboard/UIComponents";
import { StatCard } from "@/components/dashboard/SirestiCards";
import { IconCheckCircle } from "@/components/dashboard/DashboardIcons";
import { F01ApprovalCard } from "./F01ApprovalCard";

export const metadata = {
  title: "Form F01 Petunjuk Pemohon - REKSA STIMI",
};

type MatkulRow = {
  id: string;
  semester: number;
  kode: string;
  namaMatkul: string;
  sks: number;
  isRpl: boolean;
};

export default async function MahasiswaF01Page() {
  const session = await getSession();
  if (!session || session.role !== "mahasiswa") {
    redirect("/login");
  }

  await connectMongoDB();
  const [{ profile }, matkulDocs] = await Promise.all([
    getOrCreateApplicantProfile(session),
    MataKuliah.find().sort({ semester: 1, kode: 1 }).lean(),
  ]);

  const identity = (profile?.identity || {}) as { fullName?: string };
  const nama = identity.fullName || session.name || "-";
  const noReg = profile?.registrationNumber || profile?.nim || "Belum Ada";
  const periode = profile?.periodName || profile?.periode || "2026";
  const f01Approved = Boolean(profile?.progress?.f01Approved);
  const f01ApprovedAt = profile?.progress?.f01ApprovedAt
    ? new Date(profile.progress.f01ApprovedAt).toISOString()
    : null;

  const matkulRows: MatkulRow[] = matkulDocs.map((mk) => ({
    id: String(mk._id),
    semester: Number(mk.semester || 0),
    kode: mk.kode || "-",
    namaMatkul: mk.namaMatkul || "-",
    sks: Number(mk.sks || 0),
    isRpl: mk.isRpl !== false,
  }));

  const matkulBySemester = new Map<number, MatkulRow[]>();
  for (const mk of matkulRows) {
    const group = matkulBySemester.get(mk.semester) || [];
    group.push(mk);
    matkulBySemester.set(mk.semester, group);
  }
  const semesters = Array.from(matkulBySemester.keys()).sort((a, b) => a - b);

  const totalRplMk = matkulRows.filter((m) => m.isRpl).length;
  const totalSksRpl = matkulRows.filter((m) => m.isRpl).reduce((sum, m) => sum + m.sks, 0);

  return (
    <div style={{ width: "100%", paddingBottom: 40, display: "flex", flexDirection: "column", gap: 16 }}>
      <PageHero
        title="Formulir Petunjuk Pemohon (F-01)"
        subtitle="Baca seluruh panduan, daftar mata kuliah yang dapat direkognisi, skema asesmen, dan ketentuan RPL Tipe A sebelum menyetujui."
        tone={f01Approved ? "success" : "primary"}
        rightContent={
          <Link href="/dashboard/mahasiswa" className="reksa-btn reksa-btn-secondary">
            Kembali ke Dashboard
          </Link>
        }
      />

      {/* Ringkasan Identitas Pemohon */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 w-full">
        <StatCard label="Nama Pemohon" value={nama} note="Calon mahasiswa RPL" tone="primary" isTextValue />
        <StatCard label="Nomor Registrasi" value={noReg} note={`Periode ${periode}`} tone="info" isTextValue />
        <StatCard
          label="MK Bisa Diajukan RPL"
          value={`${totalRplMk} MK`}
          note={`Total ${totalSksRpl} SKS tersedia`}
          tone="success"
          isTextValue
        />
        <StatCard
          label="Status Form F-01"
          value={f01Approved ? "Disetujui" : "Belum Disetujui"}
          note={f01Approved ? "Tersedia di Pusat Download" : "Centang di bagian bawah"}
          tone={f01Approved ? "success" : "warning"}
          isTextValue
        />
      </div>

      {/* A. Pendahuluan */}
      <InfoCard title="A. Pendahuluan">
        <p style={bodyParagraph}>
          Rekognisi Pembelajaran Lampau (RPL) adalah pengakuan atas capaian pembelajaran seseorang yang diperoleh dari
          pendidikan formal sebelumnya, pendidikan nonformal, informal, dan/atau pengalaman kerja sebagai dasar untuk
          melanjutkan pendidikan formal serta melakukan penyetaraan dengan kualifikasi tertentu. Penyelenggaraan RPL
          berpedoman pada peraturan pendidikan tinggi tentang Rekognisi Pembelajaran Lampau yang berlaku serta
          peraturan akademik dan pedoman penyelenggaraan RPL yang ditetapkan oleh{" "}
          <strong>STIMI YAPMI Makassar</strong>. Bagi lulusan SMA/SMK/MA atau sederajat maupun
          peserta yang pernah menempuh pendidikan tinggi namun terputus, RPL Tipe A memberikan kesempatan memperoleh
          pengakuan kredit akademik atas pengalaman kerja mandiri, perusahaan, maupun lembaga pemerintahan.
        </p>
        <p style={{ ...bodyParagraph, marginTop: 10 }}>
          Melalui skema RPL Tipe A pada <strong>Program Studi S1 Manajemen STIMI YAPMI Makassar</strong>, kompetensi
          pemohon disetarakan dengan capaian pembelajaran mata kuliah melalui mekanisme{" "}
          <strong>Transfer SKS</strong> dan/atau <strong>Perolehan SKS</strong> berdasarkan asesmen portofolio yang
          sahih, otentik, terkini, dan memadai (VATM). Pengakuan kredit akademik diberikan paling banyak{" "}
          <strong>70% dari total beban studi program studi</strong> (tidak termasuk Tugas Akhir/Skripsi yang tetap
          wajib ditempuh secara reguler), dan seluruh hasilnya dilaporkan secara resmi ke sistem nasional{" "}
          <strong>SIERRA Kemdiktisaintek</strong> serta <strong>PDDIKTI</strong>.
        </p>
        <p style={{ ...bodyParagraph, marginTop: 10 }}>
          Untuk mendukung penyelenggaraan RPL yang transparan, terstruktur, dan akuntabel,{" "}
          <strong>STIMI YAPMI Makassar</strong> menghadirkan{" "}
          <strong>REKSA STIMI (Rekognisi, Evaluasi, dan Konversi Akademik — Sistem Informasi RPL STIMI)</strong>{" "}
          sebagai portal layanan digital terpadu. Melalui sistem REKSA STIMI, seluruh alur RPL dijalankan secara
          daring mulai dari pendaftaran akun, verifikasi pembayaran dan berkas administrasi, pengisian biodata serta
          daftar riwayat hidup (F-07), pemilihan mata kuliah konversi (F-02), pembelajaran dan uji kompetensi mandiri,
          penyusunan evaluasi diri beserta unggah portofolio bukti VATM (F-03), hingga asesmen tim penilai, penetapan
          konversi SKS oleh pimpinan akademik, serta penerbitan dokumen legal RPL yang terintegrasi untuk pelaporan
          ke <strong>SIERRA Kemdiktisaintek</strong> dan <strong>PDDIKTI</strong>.
        </p>
        <p style={{ ...bodyParagraph, marginTop: 10 }}>
          Dokumen Petunjuk Pemohon (F-01) ini merincikan tata cara pengajuan pada portal REKSA STIMI, daftar mata
          kuliah kurikulum, Capaian Pembelajaran Lulusan (CPL), skema pengakuan hasil asesmen, serta ketentuan SKS
          yang dapat diajukan maupun sisa SKS yang harus ditempuh hingga lulus.
        </p>
      </InfoCard>

      {/* B. Tata Cara Pengajuan */}
      <InfoCard title="B. Tata Cara Pengajuan pada Sistem REKSA STIMI">
        <p style={{ ...bodyParagraph, marginBottom: 14 }}>
          Seluruh proses pengajuan RPL di STIMI YAPMI Makassar dilaksanakan secara daring dan berjenjang melalui portal{" "}
          <strong>REKSA STIMI</strong>. Setiap menu akan terbuka secara berurutan setelah tahap sebelumnya selesai
          Anda lengkapi atau diverifikasi oleh pengelola:
        </p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {[
            {
              num: "1",
              title: "Registrasi Akun, Pembayaran & Berkas Legalitas",
              desc: "Buat akun REKSA STIMI, lakukan pembayaran biaya pendaftaran sesuai tarif resmi, lalu unggah bukti transfer bersama 4 berkas utama (KTP, Kartu Keluarga, Akta Kelahiran, dan Ijazah SMA/SMK/sederajat atau transkrip terakhir) untuk diverifikasi Bagian Keuangan.",
            },
            {
              num: "2",
              title: "Biodata PDDIKTI & CV Riwayat Hidup (F-07)",
              desc: "Setelah pembayaran diterima, lengkapi biodata identitas resmi sesuai standar Neo Feeder PDDIKTI beserta dokumen pendukung pada menu Biodata, lalu isi Curriculum Vitae (F-07) meliputi pendidikan formal, riwayat kerja, pelatihan, seminar, prestasi, dan organisasi.",
            },
            {
              num: "3",
              title: "Persetujuan F-01 & Pemilihan Mata Kuliah (F-02)",
              desc: "Pelajari ketentuan pada Formulir Petunjuk Pemohon (F-01) lalu centang persetujuan. Selanjutnya, pilih mata kuliah S1 Manajemen yang ingin diajukan untuk konversi (Transfer SKS atau Perolehan SKS) melalui Formulir Aplikasi RPL (F-02).",
            },
            {
              num: "4",
              title: "Pembelajaran LMS & Tes Kompetensi Mandiri",
              desc: "Ikuti pembelajaran ulang melalui modul LMS dan selesaikan uji kemampuan pada setiap klaster mata kuliah yang Anda ajukan. Kelulusan tes akan menghasilkan sertifikat kompetensi sebagai bukti tambahan yang mendukung dan membantu meningkatkan nilai maupun poin SKS yang diakui pada tahap portofolio F-03.",
            },
            {
              num: "5",
              title: "Evaluasi Diri & Unggah Portofolio (F-03)",
              desc: "Isi penilaian diri terhadap setiap Capaian Pembelajaran Mata Kuliah (CPMK) pada Formulir Evaluasi Diri (F-03), dan lampirkan bukti pendukung yang memenuhi prinsip VATM (Valid/Sahih, Asli/Otentik, Terkini, dan Memadai) seperti sertifikat, surat tugas, SK, atau dokumen kerja.",
            },
            {
              num: "6",
              title: "Asesmen Penilai, Konfirmasi Hasil & Registrasi",
              desc: "Tim penilai memverifikasi portofolio serta melakukan asesmen (dan wawancara bila diperlukan). Setelah draf konversi SKS terbit, tinjau dan konfirmasi hasilnya (atau ajukan sanggahan bila ada keberatan) hingga penetapan SK Hasil RPL dan registrasi kuliah untuk sisa SKS.",
            },
          ].map((item) => (
            <div
              key={item.num}
              style={{
                padding: "14px 16px",
                borderRadius: 10,
                background: "var(--md-surface-2)",
                border: "1px solid var(--md-outline-variant)",
                display: "flex",
                gap: 12,
                alignItems: "flex-start",
              }}
            >
              <span
                style={{
                  width: 28,
                  height: 28,
                  borderRadius: 7,
                  background: "var(--md-primary-container)",
                  color: "var(--md-on-primary-container)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 13,
                  fontWeight: 700,
                  flexShrink: 0,
                  fontVariantNumeric: "tabular-nums",
                }}
              >
                {item.num}
              </span>
              <div>
                <h3 style={{ margin: 0, fontSize: 14, fontWeight: 700, color: "var(--md-on-surface)" }}>
                  {item.title}
                </h3>
                <p style={{ margin: "4px 0 0", fontSize: 13, lineHeight: 1.5, color: "var(--md-on-surface-variant)" }}>
                  {item.desc}
                </p>
              </div>
            </div>
          ))}
        </div>
      </InfoCard>

      {/* C. Daftar Mata Kuliah */}
      <InfoCard
        title="C. Daftar Mata Kuliah Program Studi S1 Manajemen"
        badge={`${matkulRows.length} Mata Kuliah`}
      >
        <p style={{ ...bodyParagraph, marginBottom: 14 }}>
          Mata kuliah berstatus <strong>RPL</strong> dapat diajukan untuk proses rekognisi pada Form F-02. Mata kuliah
          berstatus <strong>Tidak RPL</strong> wajib ditempuh melalui perkuliahan reguler.
        </p>

        <div style={{ overflowX: "auto", border: "1px solid var(--md-outline-variant)", borderRadius: 10 }}>
          <table style={{ width: "100%", minWidth: 640, borderCollapse: "collapse", textAlign: "left" }}>
            <thead>
              <tr style={{ background: "var(--md-surface-2)", borderBottom: "1px solid var(--md-outline-variant)" }}>
                <th style={{ ...thStyle, width: 56, textAlign: "center" }}>No</th>
                <th style={{ ...thStyle, width: 120, textAlign: "center" }}>Kode</th>
                <th style={thStyle}>Nama Mata Kuliah</th>
                <th style={{ ...thStyle, width: 72, textAlign: "center" }}>SKS</th>
                <th style={{ ...thStyle, width: 130, textAlign: "center" }}>Status RPL</th>
              </tr>
            </thead>
            <tbody>
              {(() => {
                let rowNo = 0;
                return semesters.map((sem) => {
                  const rows = matkulBySemester.get(sem) || [];
                  return [
                    <tr key={`sem-${sem}`} style={{ background: "var(--md-surface-2)", borderBottom: "1px solid var(--md-outline-variant)" }}>
                      <td
                        colSpan={5}
                        style={{
                          padding: "8px 14px",
                          fontSize: 12,
                          fontWeight: 700,
                          letterSpacing: "0.04em",
                          textTransform: "uppercase",
                          color: "var(--md-primary)",
                        }}
                      >
                        Semester {sem || "-"}
                      </td>
                    </tr>,
                    ...rows.map((mk) => {
                      rowNo += 1;
                      return (
                        <tr
                          key={mk.id}
                          style={{
                            background: "var(--md-surface-1)",
                            borderBottom: "1px solid var(--md-outline-variant)",
                          }}
                        >
                          <td style={{ ...tdStyle, textAlign: "center", fontVariantNumeric: "tabular-nums", color: "var(--md-on-surface-variant)" }}>
                            {rowNo}
                          </td>
                          <td style={{ ...tdStyle, textAlign: "center", fontWeight: 600, fontVariantNumeric: "tabular-nums" }}>
                            {mk.kode}
                          </td>
                          <td style={{ ...tdStyle, fontWeight: 500 }}>{mk.namaMatkul}</td>
                          <td style={{ ...tdStyle, textAlign: "center", fontWeight: 700, fontVariantNumeric: "tabular-nums" }}>
                            {mk.sks}
                          </td>
                          <td style={{ ...tdStyle, textAlign: "center" }}>
                            <span
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                gap: 4,
                                padding: "2px 8px",
                                borderRadius: 6,
                                fontSize: 12,
                                fontWeight: 700,
                                background: mk.isRpl ? "var(--md-success-container)" : "var(--md-surface-2)",
                                color: mk.isRpl ? "var(--md-success)" : "var(--md-on-surface-variant)",
                              }}
                            >
                              {mk.isRpl ? "RPL" : "Tidak RPL"}
                            </span>
                          </td>
                        </tr>
                      );
                    }),
                  ];
                });
              })()}
            </tbody>
          </table>
        </div>
      </InfoCard>

      {/* D & E: Tahapan & Skema Pengakuan */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <InfoCard title="D. Tahapan Utama Pendaftaran RPL">
          <p style={{ ...bodyParagraph, marginBottom: 12 }}>
            STIMI YAPMI Makassar menyelenggarakan pendaftaran RPL melalui sistem <strong>REKSA STIMI</strong> agar
            setiap tahapan berjalan transparan, terukur, dan akuntabel. Secara garis besar, alur pendaftaran hingga
            perkuliahan terdiri atas lima tahapan utama berikut:
          </p>
          <ol style={{ margin: 0, paddingLeft: 20, listStyleType: "decimal", display: "flex", flexDirection: "column", gap: 8 }}>
            <li style={bodyParagraph}>
              <strong>Konsultasi & Pendaftaran:</strong> Konsultasi awal dengan pengelola RPL untuk memetakan latar
              belakang pendidikan maupun pengalaman kerja, dilanjutkan dengan pembuatan akun dan registrasi pada portal
              REKSA STIMI.
            </li>
            <li style={bodyParagraph}>
              <strong>Penyusunan Portofolio:</strong> Menyiapkan dan mengunggah bukti pengetahuan, keterampilan, serta
              sertifikat pendukung (termasuk sertifikat dari modul LMS) yang relevan dengan mata kuliah pilihan.
            </li>
            <li style={bodyParagraph}>
              <strong>Asesmen & Wawancara:</strong> Pemeriksaan keabsahan serta kecukupan dokumen portofolio oleh tim
              penilai/asesor, disertai wawancara atau uji klarifikasi apabila diperlukan.
            </li>
            <li style={bodyParagraph}>
              <strong>Penetapan Hasil:</strong> Pemimpin akademik dan panitia pleno menetapkan daftar mata kuliah serta
              jumlah SKS yang diakui berdasarkan rekomendasi hasil asesmen.
            </li>
            <li style={bodyParagraph}>
              <strong>Registrasi Kuliah:</strong> Mahasiswa melakukan registrasi akademik untuk menempuh perkuliahan
              reguler pada sisa mata kuliah dan Tugas Akhir/Skripsi yang belum atau tidak dapat direkognisi.
            </li>
          </ol>
        </InfoCard>

        <InfoCard title="E. Skema Pengakuan Hasil Asesmen">
          <p style={{ ...bodyParagraph, marginBottom: 14 }}>
            Sesuai ketentuan penyelenggaraan RPL Tipe A yang berlaku serta pedoman akademik{" "}
            <strong>STIMI YAPMI Makassar</strong>, pengakuan hasil asesmen diberikan melalui skema{" "}
            <strong>Transfer SKS</strong> dan/atau <strong>Perolehan SKS</strong>. Total kredit
            yang dapat direkognisi paling banyak <strong>70% dari beban studi program studi</strong> (tidak termasuk
            Tugas Akhir/Skripsi), dan mata kuliah yang telah diakui tidak perlu ditempuh kembali.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div style={schemeBox}>
              <p style={{ margin: 0, fontSize: 14, fontWeight: 700, color: "var(--md-primary)" }}>
                Transfer SKS (Pendidikan Formal)
              </p>
              <p style={{ margin: "6px 0 0", fontSize: 13, color: "var(--md-on-surface-variant)", lineHeight: 1.5 }}>
                Pengakuan capaian pembelajaran secara parsial dari pendidikan tinggi sebelumnya melalui asesmen
                ekivalensi transkrip akademik dan silabus/CPMK (berlaku bagi mahasiswa pindahan atau pernah putus studi
                dari perguruan tinggi lain yang terakreditasi).
              </p>
            </div>
            <div style={schemeBox}>
              <p style={{ margin: 0, fontSize: 14, fontWeight: 700, color: "var(--md-success)" }}>
                Perolehan SKS (Nonformal & Pengalaman Kerja)
              </p>
              <p style={{ margin: "6px 0 0", fontSize: 13, color: "var(--md-on-surface-variant)", lineHeight: 1.5 }}>
                Pengakuan capaian pembelajaran dari pendidikan nonformal, informal, maupun pengalaman kerja setelah
                lulus pendidikan menengah melalui asesmen portofolio VATM, sertifikat (termasuk sertifikat LMS), serta
                wawancara bila diperlukan.
              </p>
            </div>
          </div>
          <div
            style={{
              marginTop: 12,
              padding: "10px 14px",
              borderRadius: 10,
              background: "var(--md-success-container)",
              color: "var(--md-on-surface)",
              fontSize: 13,
              fontWeight: 600,
              display: "flex",
              alignItems: "center",
              gap: 8,
            }}
          >
            <span style={{ color: "var(--md-success)", display: "flex", flexShrink: 0 }}>
              <IconCheckCircle size={16} />
            </span>
            <span>
              Perguruan tinggi menetapkan daftar mata kuliah, nilai konversi, dan jumlah SKS yang direkognisi; sisa
              SKS serta Tugas Akhir/Skripsi ditempuh melalui perkuliahan reguler.
            </span>
          </div>
        </InfoCard>
      </div>

      {/* F & G: Persyaratan & Biaya */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <InfoCard title="F. Persyaratan Calon Mahasiswa">
          <p style={{ ...bodyParagraph, marginBottom: 12 }}>
            Sesuai ketentuan penyelenggaraan RPL Tipe A dan pedoman akademik{" "}
            <strong>STIMI YAPMI Makassar</strong>, calon mahasiswa Program Studi S1 Manajemen wajib memenuhi
            persyaratan berikut:
          </p>
          <ol style={{ margin: 0, paddingLeft: 20, listStyleType: "decimal", display: "flex", flexDirection: "column", gap: 8 }}>
            <li style={bodyParagraph}>
              Lulusan SMA/SMK/MA atau sederajat, dan/atau pernah menempuh pendidikan tinggi jenjang Diploma/Sarjana
              namun belum selesai (pindahan atau putus studi dari perguruan tinggi terakreditasi lain).
            </li>
            <li style={bodyParagraph}>
              Memiliki pengalaman kerja, pendidikan nonformal, dan/atau pendidikan informal yang relevan dengan
              Capaian Pembelajaran (CP) Program Studi S1 Manajemen.
            </li>
            <li style={bodyParagraph}>
              Memiliki bukti pendukung yang sahih, otentik, terkini, dan memadai (VATM) seperti ijazah/transkrip
              akademik, sertifikat pelatihan/kompetensi (termasuk sertifikat modul LMS), surat keterangan kerja, SK
              penugasan, atau portofolio hasil karya.
            </li>
            <li style={bodyParagraph}>
              Melengkapi dokumen administrasi (KTP, Kartu Keluarga, Akta Kelahiran, dan Ijazah) pada portal REKSA STIMI
              serta memenuhi ketentuan Panitia PMB STIMI YAPMI Makassar.
            </li>
          </ol>
        </InfoCard>

        <InfoCard title="G. Pendaftaran Kuliah & Ketentuan Biaya">
          <p style={bodyParagraph}>
            Setelah seluruh proses asesmen selesai, draf hasil konversi SKS disepakati (atau diselesaikan melalui
            mekanisme sanggahan), dan SK Hasil RPL ditetapkan oleh pimpinan akademik, pemohon melanjutkan tahap{" "}
            <strong>registrasi resmi sebagai mahasiswa aktif</strong> STIMI YAPMI Makassar untuk menempuh sisa SKS
            yang belum direkognisi serta Tugas Akhir/Skripsi melalui perkuliahan reguler.
          </p>
          <p style={{ ...bodyParagraph, marginTop: 10 }}>
            Seluruh komponen biaya — meliputi biaya pendaftaran dan asesmen RPL, biaya konversi SKS, hingga biaya
            perkuliahan sisa SKS — mengikuti ketetapan resmi{" "}
            <strong>Wakil Ketua II (WK II) Bagian Keuangan STIMI YAPMI Makassar</strong> sesuai tarif pada periode
            akademik berjalan yang ditampilkan pada menu Administrasi Keuangan portal REKSA STIMI.
          </p>
          <p style={{ ...bodyParagraph, marginTop: 10 }}>
            Pembayaran wajib disetorkan ke rekening resmi institusi dan diunggah buktinya pada portal untuk
            diverifikasi oleh Bagian Keuangan. Setelah terverifikasi, mahasiswa memperoleh kuitansi pembayaran resmi
            sebagai dasar aktivasi perkuliahan serta pelaporan akademik ke <strong>SIERRA Kemdiktisaintek</strong>{" "}
            dan <strong>PDDIKTI</strong>.
          </p>
        </InfoCard>
      </div>

      {/* H. Diagram Alur Tahapan Proses */}
      <InfoCard title="H. Alur Tahapan Proses RPL">
        <p style={{ ...bodyParagraph, marginBottom: 14 }}>
          Infografis berikut merangkum keseluruhan alur proses RPL Tipe A melalui portal{" "}
          <strong>REKSA STIMI</strong> dari tahap persiapan pemohon hingga registrasi kuliah sisa SKS dan pelaporan
          akademik:
        </p>
        <div
          style={{
            borderRadius: 12,
            border: "1px solid var(--md-outline-variant)",
            background: "#ffffff",
            overflow: "hidden",
          }}
        >
          <img
            src="/images/alur-proses-rpl-reksa.jpg"
            alt="Infografis Alur Tahapan Proses RPL REKSA STIMI YAPMI Makassar: 01 Pemohon & Konsultasi, 02 Registrasi Biodata & F-02, 03 Pembelajaran LMS & Sertifikat, 04 Portofolio Evaluasi Diri F-03, 05 Asesmen & Penetapan SKS, 06 Registrasi & Kuliah Sisa SKS"
            style={{ width: "100%", height: "auto", display: "block" }}
          />
        </div>
      </InfoCard>

      {/* Persetujuan Pemohon (Membuka Aplikasi RPL F-01 di Pusat Download) */}
      <F01ApprovalCard initialApproved={f01Approved} initialApprovedAt={f01ApprovedAt} />
    </div>
  );
}

function InfoCard({
  title,
  badge,
  children,
}: {
  title: string;
  badge?: string;
  children: React.ReactNode;
}) {
  return (
    <section
      style={{
        background: "var(--md-surface-1)",
        border: "1px solid var(--md-outline-variant)",
        borderRadius: 12,
        overflow: "hidden",
      }}
    >
      <div
        style={{
          padding: "16px 20px",
          borderBottom: "1px solid var(--md-outline-variant)",
          background: "var(--md-surface-2)",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: 8,
        }}
      >
        <h2 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: "var(--md-on-surface)" }}>
          {title}
        </h2>
        {badge && (
          <span
            style={{
              fontSize: 12,
              fontWeight: 700,
              padding: "3px 10px",
              borderRadius: 6,
              background: "var(--md-primary-container)",
              color: "var(--md-primary)",
              border: "1px solid var(--md-outline-variant)",
            }}
          >
            {badge}
          </span>
        )}
      </div>
      <div style={{ padding: "18px 20px" }}>{children}</div>
    </section>
  );
}

const bodyParagraph: React.CSSProperties = {
  margin: 0,
  fontSize: 14,
  lineHeight: 1.6,
  color: "var(--md-on-surface)",
};

const thStyle: React.CSSProperties = {
  padding: "10px 14px",
  fontSize: 12,
  fontWeight: 700,
  textTransform: "uppercase",
  letterSpacing: "0.04em",
  color: "var(--md-on-surface-variant)",
};

const tdStyle: React.CSSProperties = {
  padding: "10px 14px",
  fontSize: 13,
  color: "var(--md-on-surface)",
};

const schemeBox: React.CSSProperties = {
  padding: "14px 16px",
  borderRadius: 10,
  background: "var(--md-surface-2)",
  border: "1px solid var(--md-outline-variant)",
};
