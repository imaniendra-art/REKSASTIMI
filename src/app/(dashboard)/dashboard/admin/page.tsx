import Link from "next/link";
import { MenuCard, SectionHeading, StatCard } from "@/components/dashboard/SirestiCards";
import { PageHero } from "@/components/dashboard/UIComponents";
import { IconArrowRight } from "@/components/dashboard/DashboardIcons";
import { roleMenu } from "@/lib/dashboard-data";
import { connectMongoDB } from "@/lib/mongodb";
import { ApplicantProfile } from "@/models/ApplicantProfile";
import { Payment } from "@/models/Payment";
import { User } from "@/models/User";
import { Period } from "@/models/Period";
import { getSession } from "@/lib/session";

export default async function AdminDashboardPage() {
  await connectMongoDB();
  const session = await getSession();
  const userName = session?.name || "Admin";

  const [
    totalPendaftar,
    penilaiAktif,
    prosesAsesmen,
    pembayaranMenunggu,
    siapPlotting,
    butuhKonfirmasi,
    siapPleno,
    lulus,
    activePeriod,
  ] = await Promise.all([
    ApplicantProfile.countDocuments(),
    User.countDocuments({ role: "penilai", status: "aktif" }),
    ApplicantProfile.countDocuments({
      statusRpl: { $in: ["ASESMEN_F02", "ASESMEN_KOMPETENSI", "EVALUASI_F03", "EVALUASI_ASESOR"] },
    }),
    Payment.countDocuments({ statusVerifikasi: "Proses" }),
    ApplicantProfile.countDocuments({ statusRpl: { $in: ["ASESMEN_KOMPETENSI", "EVALUASI_F03"] } }),
    ApplicantProfile.countDocuments({ statusRpl: "KONFIRMASI_HASIL" }),
    ApplicantProfile.countDocuments({ statusRpl: "SIAP_PLENO" }),
    ApplicantProfile.countDocuments({ statusRpl: "LULUS" }),
    Period.findOne({ isActive: true }).lean(),
  ]);

  const latestPeriod = activePeriod ? activePeriod.namaPeriode : "Belum Ada";

  const operasional = roleMenu.admin.slice(1, 5);
  const administrasi = roleMenu.admin.slice(5);

  const stats = [
    { label: "Total Pendaftar", value: String(totalPendaftar), note: "Seluruh mahasiswa RPL", tone: "primary" },
    { label: "Penilai Aktif", value: String(penilaiAktif), note: "Penilai siap bertugas", tone: "info" },
    { label: "Proses Asesmen", value: String(prosesAsesmen), note: "Dalam tahap evaluasi", tone: "warning" },
    { label: "Lulus RPL", value: String(lulus), note: "SK sudah diterbitkan", tone: "success" },
    { label: "Siap Plotting F03", value: String(siapPlotting), note: "Pengisian F03 / siap plotting", tone: "dark" },
    { label: "Butuh Konfirmasi", value: String(butuhKonfirmasi), note: "Hasil asesmen menunggu", tone: "danger" },
    { label: "Siap Pleno", value: String(siapPleno), note: "Siap difinalisasi admin", tone: "secondary" },
    { label: "Batch Aktif", value: latestPeriod, note: "Periode berjalan saat ini", tone: "primary", isTextValue: true },
  ] as const;

  const queues = [
    {
      title: "Validasi Pembayaran Keuangan",
      desc: "Bukti transfer mahasiswa baru maupun pembayaran lanjutan menunggu verifikasi bagian keuangan.",
      count: pembayaranMenunggu,
      href: "/dashboard/keuangan",
      action: "Validasi Keuangan",
    },
    {
      title: "Siap Plotting Penilai F03",
      desc: "Mahasiswa telah mengisi F03/F02 dan perlu ditugaskan ke penilai klaster.",
      count: siapPlotting,
      href: "/dashboard/admin/plotting-f03",
      action: "Buka Plotting",
    },
    {
      title: "Hasil Penilaian Butuh Konfirmasi",
      desc: "Evaluasi F03 dari penilai perlu ditinjau sebelum masuk tahap pleno.",
      count: butuhKonfirmasi,
      href: "/dashboard/admin/hasil-penilaian-f03",
      action: "Tinjau Hasil",
    },
    {
      title: "Finalisasi & Berita Acara Pleno",
      desc: "Peserta telah lolos konfirmasi dan siap dibuatkan BA Pleno maupun SK hasil RPL.",
      count: siapPleno,
      href: "/dashboard/admin/finalisasi-rpl",
      action: "Buka Finalisasi",
    },
  ];

  return (
    <div style={{ width: "100%" }}>
      <PageHero
        variant="campus"
        title={`Selamat datang, ${userName}`}
        subtitle="Ringkasan operasional, antrean prioritas penilaian, dan navigasi modul REKSA STIMI YAPMI Makassar."
        rightContent={
          <>
            <Link href="/dashboard/admin/mahasiswa/data-pendaftar" className="reksa-btn reksa-btn-secondary">
              Data Pendaftar
            </Link>
            <Link href="/dashboard/admin/plotting-f03" className="reksa-btn reksa-btn-primary">
              Plotting F03
            </Link>
          </>
        }
      />

      {/* KPI Grid (Spacious 4x2 on desktop) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 w-full" style={{ marginBottom: 24 }}>
        {stats.map((s) => (
          <StatCard
            key={s.label}
            label={s.label}
            value={s.value}
            note={s.note}
            tone={s.tone}
            isTextValue={"isTextValue" in s ? s.isTextValue : false}
          />
        ))}
      </div>

      {/* Priority Action Queue */}
      <section style={{ marginBottom: 28 }}>
        <SectionHeading
          title="Antrean Kerja Prioritas"
          subtitle="Tahapan yang membutuhkan tindak lanjut admin pada periode berjalan."
        />
        <div
          style={{
            background: "var(--md-surface-1)",
            border: "1px solid var(--md-outline-variant)",
            borderRadius: 14,
            boxShadow: "var(--md-shadow-1)",
            overflow: "hidden",
          }}
        >
          {queues.map((q, idx) => {
            const hasPending = q.count > 0;
            return (
              <div
                key={q.title}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                style={{
                  padding: "15px 20px",
                  borderTop: idx > 0 ? "1px solid var(--md-outline-variant)" : "none",
                }}
              >
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", marginBottom: 3 }}>
                    <span style={{ fontSize: 14, fontWeight: 700, color: "var(--md-on-surface)" }}>
                      {q.title}
                    </span>
                    <span
                      style={{
                        fontSize: 11,
                        fontWeight: 700,
                        padding: "2px 8px",
                        borderRadius: 6,
                        fontVariantNumeric: "tabular-nums",
                        background: hasPending ? "var(--md-warning-container)" : "var(--md-success-container)",
                        color: hasPending ? "var(--md-warning)" : "var(--md-success)",
                      }}
                    >
                      {hasPending ? `${q.count} menunggu` : "Tidak ada antrean"}
                    </span>
                  </div>
                  <p style={{ fontSize: 12.5, color: "var(--md-on-surface-variant)", margin: 0, lineHeight: 1.45 }}>
                    {q.desc}
                  </p>
                </div>

                <Link
                  href={q.href}
                  className="reksa-btn reksa-btn-secondary"
                  style={{ flexShrink: 0, minHeight: 36, fontSize: 12.5 }}
                >
                  <span>{q.action}</span>
                  <IconArrowRight size={14} />
                </Link>
              </div>
            );
          })}
        </div>
      </section>

      {/* Module Directories */}
      <section style={{ marginBottom: 26 }}>
        <SectionHeading
          title="Operasional RPL"
          subtitle="Pengelolaan mahasiswa, kurikulum, penilai, dan asesmen kompetensi."
        />
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5 w-full">
          {operasional.map((item) => (
            <MenuCard item={item} key={item.label} disabled={false} />
          ))}
        </div>
      </section>

      <section>
        <SectionHeading
          title="Administrasi & Dokumen Legal"
          subtitle="Penerbitan SK, pusat dokumen, keuangan, periode, dan manajemen akun."
        />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-3.5 w-full">
          {administrasi.map((item) => (
            <MenuCard item={item} key={item.label} disabled={false} />
          ))}
        </div>
      </section>
    </div>
  );
}
