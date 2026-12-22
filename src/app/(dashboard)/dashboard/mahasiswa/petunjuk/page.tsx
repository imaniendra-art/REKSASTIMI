import Link from "next/link";
import { PageHero } from "@/components/dashboard/UIComponents";
import { SectionHeading } from "@/components/dashboard/SirestiCards";
import { IconArrowRight } from "@/components/dashboard/DashboardIcons";

const steps = [
  {
    num: "1",
    title: "Pembayaran & 4 Berkas",
    desc: "Transfer biaya pendaftaran (atau pembayaran awal) lalu unggah bukti bayar bersama KTP, KK, Akta Lahir, dan Ijazah SMA/sederajat.",
  },
  {
    num: "2",
    title: "Biodata Diri",
    desc: "Setelah pembayaran diverifikasi bagian keuangan, lengkapi data diri, orang tua, alamat, dan kontak sesuai dokumen resmi.",
  },
  {
    num: "3",
    title: "CV Riwayat Hidup (F-07)",
    desc: "Isi riwayat pendidikan, pekerjaan, pelatihan, penghargaan, dan organisasi sebagai dasar rekognisi.",
  },
  {
    num: "4",
    title: "Form F-02",
    desc: "Pilih mata kuliah RPL yang ingin dikonversi melalui jalur Transfer atau Perolehan SKS.",
  },
  {
    num: "5",
    title: "Asesmen Kompetensi",
    desc: "Pelajari materi klaster dan ikuti tes capaian pembelajaran mandiri sesuai mata kuliah pilihan Anda.",
  },
  {
    num: "6",
    title: "Form F-03",
    desc: "Lengkapi evaluasi diri dan lampirkan bukti portofolio untuk setiap mata kuliah yang diajukan.",
  },
  {
    num: "7",
    title: "Verifikasi Penilai",
    desc: "Tim penilai memeriksa kesesuaian evaluasi diri, nilai asesmen, dan bukti portofolio Anda.",
  },
  {
    num: "8",
    title: "Konfirmasi & SK Akhir",
    desc: "Tinjau hasil RPL Anda (terima atau ajukan sanggahan), lalu tunggu pengesahan rapat pleno dan penerbitan SK.",
  },
];

const guides = [
  {
    title: "Mulai Langkah Pertama",
    desc: "Konfirmasi pembayaran pendaftaran (atau pembayaran awal) dan unggah 4 berkas legalitas untuk membuka seluruh modul.",
    href: "/dashboard/mahasiswa/keuangan",
    cta: "Buka Administrasi Keuangan",
  },
  {
    title: "Pusat Download Dokumen",
    desc: "Akses formulir resmi F-01, F-02, F-03, F-07, kwitansi pembayaran terverifikasi, dan dokumen hasil RPL Anda.",
    href: "/dashboard/mahasiswa/download",
    cta: "Buka Pusat Download",
  },
];

export default function MahasiswaPetunjukPage() {
  return (
    <div style={{ width: "100%", paddingBottom: 32 }}>
      <PageHero
        title="Petunjuk Penggunaan REKSA"
        subtitle="Ikuti urutan resmi berikut untuk menyelesaikan proses pendaftaran dan asesmen RPL Tipe A."
        tone="primary"
        rightContent={
          <Link href="/dashboard/mahasiswa" className="reksa-btn reksa-btn-secondary">
            Kembali ke Dashboard
          </Link>
        }
      />

      <section style={{ marginBottom: 24 }}>
        <SectionHeading
          title="8 Tahapan Resmi Pendaftaran RPL"
          subtitle="Alur dimulai dari verifikasi pembayaran dan 4 berkas legalitas sebelum membuka formulir akademik."
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 w-full">
          {steps.map((step) => (
            <div
              key={step.num}
              style={{
                borderRadius: 12,
                padding: "18px",
                background: "var(--md-surface-1)",
                border: "1px solid var(--md-outline-variant)",
                display: "flex",
                flexDirection: "column",
                gap: 12,
              }}
            >
              <div
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: 8,
                  background: "var(--md-primary-container)",
                  color: "var(--md-on-primary-container)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 13,
                  fontWeight: 700,
                  fontVariantNumeric: "tabular-nums",
                }}
              >
                {step.num}
              </div>
              <div>
                <h2 style={{ margin: 0, fontSize: 14, fontWeight: 700, color: "var(--md-on-surface)", lineHeight: 1.35 }}>
                  {step.title}
                </h2>
                <p style={{ margin: "6px 0 0", fontSize: 13, lineHeight: 1.5, color: "var(--md-on-surface-variant)" }}>
                  {step.desc}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section
        style={{
          borderRadius: 12,
          padding: "20px",
          background: "var(--md-surface-1)",
          border: "1px solid var(--md-outline-variant)",
        }}
      >
        <p style={{ margin: 0, fontSize: 12, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em", color: "var(--md-primary)" }}>
          Akses Cepat
        </p>
        <h2 style={{ margin: "4px 0 14px", fontSize: 16, fontWeight: 700, color: "var(--md-on-surface)" }}>
          Tindakan dan Berkas Pendukung
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 w-full">
          {guides.map((guide) => (
            <Link
              key={guide.title}
              href={guide.href}
              className="dashboard-menu-card"
              style={{
                borderRadius: 12,
                padding: "18px",
                background: "var(--md-surface-2)",
                border: "1px solid var(--md-outline-variant)",
                textDecoration: "none",
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
                gap: 12,
              }}
            >
              <div>
                <h3 style={{ margin: 0, fontSize: 14, fontWeight: 700, color: "var(--md-on-surface)" }}>
                  {guide.title}
                </h3>
                <p style={{ margin: "6px 0 0", fontSize: 13, lineHeight: 1.5, color: "var(--md-on-surface-variant)" }}>
                  {guide.desc}
                </p>
              </div>
              <span
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                  fontSize: 13,
                  fontWeight: 600,
                  color: "var(--md-primary)",
                }}
              >
                <span>{guide.cta}</span>
                <IconArrowRight size={14} />
              </span>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
