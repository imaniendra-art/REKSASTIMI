import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { connectMongoDB } from "@/lib/mongodb";
import { getOrCreateApplicantProfile } from "@/lib/applicant-profile";
import { MataKuliah } from "@/models/MataKuliah";
import { PageHero } from "@/components/dashboard/UIComponents";
import { StatCard } from "@/components/dashboard/SirestiCards";
import { IconArrowRight, IconCheckCircle } from "@/components/dashboard/DashboardIcons";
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
        badgeText={f01Approved ? "Telah Disetujui" : "Perlu Persetujuan"}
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
      <InfoCard kicker="Bagian A" title="Pendahuluan">
        <p style={bodyParagraph}>
          Rekognisi Pembelajaran Lampau (RPL) adalah pengakuan atas capaian pembelajaran seseorang yang diperoleh dari
          pendidikan nonformal, informal, dan/atau pengalaman kerja sebagai dasar untuk melanjutkan pendidikan formal
          dan melakukan penyetaraan dengan kualifikasi tertentu. Bagi lulusan SMA/sederajat maupun peserta yang pernah
          menempuh kuliah namun terputus, RPL memberikan kesempatan untuk memperoleh pengakuan kredit akademik atas
          pengalaman kerja mandiri, perusahaan, atau lembaga pemerintahan.
        </p>
        <p style={{ ...bodyParagraph, marginTop: 10 }}>
          Melalui skema ini, kompetensi dari pengalaman Anda disetarakan dengan capaian pembelajaran mata kuliah pada{" "}
          <strong>Program Studi S1 Manajemen STIMI YAPMI Makassar</strong>. Dokumen F-01 merincikan daftar mata kuliah,
          Capaian Pembelajaran Lulusan (CPL), dan jumlah SKS yang dapat diajukan.
        </p>
      </InfoCard>

      {/* B. Tata Cara Pengajuan */}
      <InfoCard kicker="Bagian B" title="Tata Cara Pengajuan pada Sistem REKSA">
        <p style={{ ...bodyParagraph, marginBottom: 12 }}>
          Seluruh proses pengajuan RPL di STIMI YAPMI dilakukan secara digital melalui portal REKSA dengan urutan berikut:
        </p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {[
            { num: "1", title: "Registrasi, Pembayaran & Berkas", desc: "Buat akun REKSA, konfirmasi pembayaran pendaftaran (atau pembayaran awal), lalu unggah KTP, KK, Akta Lahir, dan Ijazah SMA/sederajat." },
            { num: "2", title: "Biodata, CV & Persetujuan F-01", desc: "Setelah pembayaran diverifikasi, lengkapi Biodata (F-01), CV Riwayat Hidup (F-07), lalu baca dan setujui Formulir Petunjuk Pemohon (F-01)." },
            { num: "3", title: "Form F-02 & Asesmen Mandiri", desc: "Pilih mata kuliah yang diajukan untuk direkognisi melalui Form F-02, lalu selesaikan modul belajar dan tes capaian pembelajaran mandiri." },
            { num: "4", title: "Portofolio F-03 & Penilaian", desc: "Susun evaluasi diri pada Form F-03 dengan bukti pendukung sah (sertifikat, surat tugas, dokumen kerja) untuk diverifikasi tim penilai." },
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
        kicker="Bagian C"
        title="Daftar Mata Kuliah Program Studi S1 Manajemen"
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
        <InfoCard kicker="Bagian D" title="Tahapan Utama Pendaftaran RPL">
          <ol style={{ margin: 0, paddingLeft: 20, display: "flex", flexDirection: "column", gap: 8 }}>
            <li style={bodyParagraph}>
              <strong>Konsultasi & Pendaftaran:</strong> Konsultasi awal dengan pengelola RPL dan pembuatan akun REKSA.
            </li>
            <li style={bodyParagraph}>
              <strong>Penyusunan Portofolio:</strong> Menyiapkan bukti pengetahuan dan keterampilan yang relevan dengan mata kuliah pilihan.
            </li>
            <li style={bodyParagraph}>
              <strong>Asesmen & Wawancara:</strong> Pemeriksaan validitas dokumen oleh tim penilai serta wawancara bila diperlukan.
            </li>
            <li style={bodyParagraph}>
              <strong>Penetapan Hasil:</strong> Institusi menetapkan jumlah SKS yang direkognisi berdasarkan hasil asesmen.
            </li>
            <li style={bodyParagraph}>
              <strong>Registrasi Kuliah:</strong> Mahasiswa mendaftar untuk mengikuti perkuliahan pada sisa mata kuliah yang belum diakui.
            </li>
          </ol>
        </InfoCard>

        <InfoCard kicker="Bagian E" title="Skema Pengakuan Hasil Asesmen">
          <p style={{ ...bodyParagraph, marginBottom: 14 }}>
            Pengakuan hasil asesmen berupa <strong>Transfer SKS</strong> atau <strong>Perolehan SKS</strong>. Mata
            kuliah yang telah direkognisi tidak perlu ditempuh kembali.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div style={schemeBox}>
              <p style={{ margin: 0, fontSize: 12, fontWeight: 700, color: "var(--md-primary)", textTransform: "uppercase" }}>
                Jalur Formal
              </p>
              <p style={{ margin: "6px 0 0", fontSize: 14, fontWeight: 700, color: "var(--md-on-surface)" }}>
                Transfer SKS
              </p>
              <p style={{ margin: "4px 0 0", fontSize: 13, color: "var(--md-on-surface-variant)", lineHeight: 1.45 }}>
                Capaian pembelajaran dari pendidikan formal sebelumnya melalui asesmen ekivalensi.
              </p>
            </div>
            <div style={schemeBox}>
              <p style={{ margin: 0, fontSize: 12, fontWeight: 700, color: "var(--md-success)", textTransform: "uppercase" }}>
                Nonformal & Kerja
              </p>
              <p style={{ margin: "6px 0 0", fontSize: 14, fontWeight: 700, color: "var(--md-on-surface)" }}>
                Perolehan SKS
              </p>
              <p style={{ margin: "4px 0 0", fontSize: 13, color: "var(--md-on-surface-variant)", lineHeight: 1.45 }}>
                Capaian pembelajaran dari pendidikan nonformal, informal, atau pengalaman kerja melalui portofolio.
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
            <span>Perguruan tinggi menetapkan daftar mata kuliah yang direkognisi.</span>
          </div>
        </InfoCard>
      </div>

      {/* F & G: Persyaratan & Biaya */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <InfoCard kicker="Bagian F" title="Persyaratan Calon Mahasiswa">
          <ol style={{ margin: 0, paddingLeft: 20, display: "flex", flexDirection: "column", gap: 8 }}>
            <li style={bodyParagraph}>
              Lulusan SMA/SMK/MA atau sederajat, dan/atau pernah mengikuti kuliah jenjang Diploma/Sarjana namun belum selesai.
            </li>
            <li style={bodyParagraph}>
              Memiliki pengalaman kerja yang relevan dengan Capaian Pembelajaran (CP) Program Studi S1 Manajemen.
            </li>
            <li style={bodyParagraph}>
              Memiliki bukti pendukung sah seperti sertifikat pelatihan, surat keterangan kerja, portofolio hasil karya, atau dokumen terkait.
            </li>
            <li style={bodyParagraph}>
              Memenuhi persyaratan administrasi yang ditetapkan Panitia PMB STIMI YAPMI Makassar.
            </li>
          </ol>
        </InfoCard>

        <InfoCard kicker="Bagian G" title="Pendaftaran Kuliah & Ketentuan Biaya">
          <p style={bodyParagraph}>
            Setelah selesai mengikuti proses asesmen dan hasilnya disepakati, tahap selanjutnya adalah registrasi resmi
            sebagai mahasiswa untuk menempuh sisa SKS yang belum direkognisi.
          </p>
          <p style={{ ...bodyParagraph, marginTop: 10 }}>
            Seluruh biaya operasional dan administrasi mengikuti ketentuan yang ditetapkan oleh{" "}
            <strong>Wakil Ketua II (WK II) Bagian Keuangan STIMI YAPMI Makassar</strong> sesuai tabel biaya pada periode
            akademik berjalan.
          </p>
        </InfoCard>
      </div>

      {/* H. Diagram Alur Tahapan Proses */}
      <InfoCard kicker="Bagian H" title="Alur Tahapan Proses RPL">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {[
            "Pemohon / Calon (Perorangan)",
            "Pendaftaran & Konsultasi Online (REKSA)",
            "Evaluasi Diri & Bukti Portofolio",
            "Pemeriksaan Validitas & Asesmen",
            "Penetapan Hasil & Jumlah SKS Diakui",
            "Registrasi & Perkuliahan Sisa SKS",
          ].map((label, idx, arr) => (
            <div
              key={label}
              style={{
                padding: "14px 16px",
                borderRadius: 10,
                background: idx === arr.length - 1 ? "var(--md-success-container)" : "var(--md-surface-2)",
                border: "1px solid var(--md-outline-variant)",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 10,
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0 }}>
                <span
                  style={{
                    width: 26,
                    height: 26,
                    borderRadius: 7,
                    background: "var(--md-surface-1)",
                    border: "1px solid var(--md-outline-variant)",
                    color: idx === arr.length - 1 ? "var(--md-success)" : "var(--md-primary)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: 12,
                    fontWeight: 700,
                    flexShrink: 0,
                    fontVariantNumeric: "tabular-nums",
                  }}
                >
                  {idx + 1}
                </span>
                <span style={{ fontSize: 13, fontWeight: 600, color: "var(--md-on-surface)", lineHeight: 1.35 }}>
                  {label}
                </span>
              </div>
              {idx < arr.length - 1 && (
                <span style={{ color: "var(--md-on-surface-variant)", display: "flex", flexShrink: 0 }}>
                  <IconArrowRight size={14} />
                </span>
              )}
            </div>
          ))}
        </div>
      </InfoCard>

      {/* Persetujuan Pemohon (Membuka Aplikasi RPL F-01 di Pusat Download) */}
      <F01ApprovalCard initialApproved={f01Approved} initialApprovedAt={f01ApprovedAt} />
    </div>
  );
}

function InfoCard({
  kicker,
  title,
  badge,
  children,
}: {
  kicker: string;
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
        <div>
          <p
            style={{
              margin: 0,
              fontSize: 12,
              fontWeight: 700,
              letterSpacing: "0.06em",
              textTransform: "uppercase",
              color: "var(--md-primary)",
            }}
          >
            {kicker}
          </p>
          <h2 style={{ margin: "2px 0 0", fontSize: 16, fontWeight: 700, color: "var(--md-on-surface)" }}>
            {title}
          </h2>
        </div>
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
