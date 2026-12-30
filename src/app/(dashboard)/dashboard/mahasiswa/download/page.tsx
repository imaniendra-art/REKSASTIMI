import { ensureRegistrationPayment } from "@/lib/payment-guard";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connectMongoDB } from "@/lib/mongodb";
import { getSession } from "@/lib/session";
import { ApplicantProfile } from "@/models/ApplicantProfile";
import { F02Pengajuan } from "@/models/F02Pengajuan";
import { Payment } from "@/models/Payment";
import { PenilaiPlotting } from "@/models/PenilaiPlotting";
import { PenilaiProfile } from "@/models/PenilaiProfile";
import { User } from "@/models/User";
import { PageHero } from "@/components/dashboard/UIComponents";
import { IconCheckCircle, IconInfo, IconLock } from "@/components/dashboard/DashboardIcons";

type DownloadItem = {
  title: string;
  desc: string;
  status: "available" | "locked" | "pending";
  actionLabel: string;
  href?: string;
  tone: string;
  meta?: string;
};

export const metadata = {
  title: "Pusat Unduhan & Dokumen RPL - REKSA STIMI",
};

export default async function MahasiswaDownloadPage() {
  const session = await getSession();
  if (!session || session.role !== "mahasiswa") {
    redirect("/login");
  }
  await ensureRegistrationPayment(session.id);

  await connectMongoDB();

  const [profile, f02Count, payments, plottings] = await Promise.all([
    ApplicantProfile.findOne({ userId: session.id }).lean(),
    F02Pengajuan.countDocuments({ userId: session.id }),
    Payment.find({ userId: session.id }).sort({ tanggalBayar: -1 }).lean(),
    PenilaiPlotting.find({ mahasiswaId: session.id, status: { $ne: "Dibatalkan" } })
      .select("penilaiId")
      .lean(),
  ]);

  const penilaiIds = [...new Set((plottings as any[]).map((p) => p.penilaiId?.toString()).filter(Boolean))];
  const [penilaiUsers, penilaiProfiles] =
    penilaiIds.length > 0
      ? await Promise.all([
          User.find({ _id: { $in: penilaiIds } }).select("name").lean(),
          PenilaiProfile.find({ userId: { $in: penilaiIds } }).select("userId jenisPenilai namaLengkap").lean(),
        ])
      : [[], []];

  const penilaiProfileMap = new Map(
    (penilaiProfiles as any[]).map((pp) => [pp.userId.toString(), pp])
  );
  const penilaiItems: DownloadItem[] = (penilaiUsers as any[]).map((u) => {
    const uid = u._id.toString();
    const pp = penilaiProfileMap.get(uid);
    const isPraktisi = String(pp?.jenisPenilai || "").toLowerCase() === "praktisi";
    const code = isPraktisi ? "F-05" : "F-04";
    const displayName = pp?.namaLengkap || u.name || "Penilai";
    return {
      title: `Biodata Penilai (${code})`,
      desc: isPraktisi
        ? "Curriculum Vitae resmi Tim Penilai Praktisi / Industri."
        : "Curriculum Vitae resmi Tim Penilai Akademisi.",
      status: "available" as const,
      actionLabel: `Buka ${code}`,
      href: isPraktisi ? `/mahasiswa/cetak-f05/${uid}` : `/mahasiswa/cetak-f04/${uid}`,
      tone: "var(--md-primary)",
      meta: `${displayName} • ${isPraktisi ? "Praktisi" : "Akademisi"}`,
    };
  });

  const acceptedPayments = payments.filter((payment) => payment.statusVerifikasi === "Diterima");
  const latestPayment = payments[0];
  const registrationNumber = profile?.registrationNumber || profile?.nim || "-";
  const statusRpl = profile?.statusRpl || "PENDAFTARAN";
  const f01Approved = Boolean(profile?.progress?.f01Approved);
  const canViewResult = ["KONFIRMASI_HASIL", "SIAP_PLENO", "LULUS"].includes(statusRpl);
  const canDownloadFinal = ["SIAP_PLENO", "LULUS"].includes(statusRpl);

  const adminItems: DownloadItem[] = [
    {
      title: "Aplikasi RPL (F-01)",
      desc: "Formulir petunjuk pemohon dan aplikasi resmi mahasiswa RPL.",
      status: f01Approved ? "available" : "locked",
      actionLabel: f01Approved ? "Buka F01" : "Setujui F01",
      href: f01Approved ? "/mahasiswa/cetak-f01" : "/dashboard/mahasiswa/f01",
      tone: f01Approved ? "var(--md-primary)" : "var(--md-warning)",
      meta: f01Approved
        ? registrationNumber !== "-"
          ? `Disetujui • No. Reg: ${registrationNumber}`
          : "Telah disetujui pemohon"
        : "Baca & setujui Form F01 terlebih dahulu",
    },
    {
      title: "Asesmen RPL (F-02)",
      desc: "Formulir daftar mata kuliah konversi dan jalur pengajuan RPL.",
      status: f02Count > 0 ? "available" : "pending",
      actionLabel: f02Count > 0 ? "Buka F02" : "Isi F02",
      href: f02Count > 0 ? "/mahasiswa/cetak-f02" : "/dashboard/mahasiswa/f02",
      tone: f02Count > 0 ? "var(--md-primary)" : "var(--md-warning)",
      meta: f02Count > 0 ? `${f02Count} mata kuliah diajukan` : "Belum simpan pengajuan F02",
    },
    {
      title: "Riwayat Hidup (F-07)",
      desc: "Curriculum Vitae resmi, pendidikan, pelatihan, organisasi, dan kerja.",
      status: "available",
      actionLabel: "Buka F07",
      href: "/mahasiswa/cetak-f07",
      tone: "var(--md-primary)",
      meta: "Formulir CV lengkap terintegrasi",
    },
    {
      title: "Surat Sanggahan Hasil",
      desc: "Format resmi konfirmasi atau sanggahan hasil asesmen konversi.",
      status: canViewResult ? "available" : "locked",
      actionLabel: canViewResult ? "Buka Surat" : "Terkunci",
      href: canViewResult ? "/mahasiswa/cetak-sanggahan" : undefined,
      tone: "var(--md-warning)",
      meta: canViewResult ? "Siap dicetak setelah hasil terbit" : "Tersedia saat pengumuman hasil",
    },
    ...penilaiItems,
  ];

  const existingF03Klasters = await import("@/models/F03Evaluasi").then((m) =>
    m.F03Evaluasi.distinct("klasterId", { userId: session.id })
  );
  const Klaster = await import("@/models/Klaster").then((m) => m.Klaster);
  const userKlasters = await Klaster.find({ _id: { $in: existingF03Klasters } }).lean();

  const f03Items: DownloadItem[] =
    userKlasters.length > 0
      ? userKlasters.map((k: { _id: unknown; namaKlaster: string }) => ({
          title: `F-03: ${k.namaKlaster}`,
          desc: "Formulir evaluasi diri dan bukti portofolio asesi klaster.",
          status: "available" as const,
          actionLabel: "Buka F03",
          href: `/mahasiswa/cetak-f03/${String(k._id)}`,
          tone: "var(--md-primary)",
          meta: "Dokumen portofolio klaster",
        }))
      : [
          {
            title: "Form Evaluasi Diri (F-03)",
            desc: "Formulir evaluasi diri berdasarkan mata kuliah konversi RPL.",
            status: statusRpl === "EVALUASI_F03" || f02Count > 0 ? "available" : "locked",
            actionLabel: statusRpl === "EVALUASI_F03" || f02Count > 0 ? "Buka F03" : "Terkunci",
            href: "/dashboard/mahasiswa/f03",
            tone: "var(--md-primary)",
            meta: f02Count > 0 ? "Siap pengisian berkas portofolio" : "Selesaikan F-02 terlebih dahulu",
          },
        ];

  const evaluationItems: DownloadItem[] = [
    ...f03Items,
    {
      title: "Berita Acara Asesmen",
      desc: "Rekapitulasi nilai dan hasil evaluasi setelah divalidasi penilai.",
      status: canDownloadFinal ? "available" : "locked",
      actionLabel: canDownloadFinal ? "Lihat Hasil" : "Terkunci",
      href: canDownloadFinal ? "/dashboard/mahasiswa/hasil-rpl" : undefined,
      tone: "var(--md-success)",
      meta: canDownloadFinal ? "Hasil rekognisi siap ditinjau" : "Menunggu verifikasi penilai",
    },
  ];

  const AssessmentAttemptModel = await import("@/models/AssessmentAttempt").then((m) => m.AssessmentAttempt);
  const userAttempts = await AssessmentAttemptModel.find({ userId: session.id, status: "Completed" })
    .populate("klasterId", "namaKlaster")
    .lean();

  const kompetensiCertItems: DownloadItem[] = userAttempts.map((attempt) => {
    const klasterRef = attempt.klasterId as { _id?: unknown; namaKlaster?: string } | string | undefined;
    const klasterName = typeof klasterRef === "object" && klasterRef?.namaKlaster ? klasterRef.namaKlaster : "Klaster";
    const klasterId = typeof klasterRef === "object" && klasterRef?._id ? String(klasterRef._id) : String(klasterRef || "");

    return {
      title: `Sertifikat: ${klasterName}`,
      desc: "Sertifikat kelulusan uji asesmen mandiri klaster kompetensi.",
      status: "available" as const,
      actionLabel: "Lihat",
      href: `/mahasiswa/cetak-sertifikat/${klasterId}`,
      tone: "var(--md-warning)",
      meta: `No: ${attempt.certificateNumber || "-"}`,
    };
  });

  const certificateItems: DownloadItem[] = [
    ...kompetensiCertItems,
    {
      title: "Sertifikat Kelulusan RPL (SK Akhir)",
      desc: "Sertifikat dan Surat Keputusan (SK) kelulusan konversi akademik.",
      status: statusRpl === "LULUS" ? "available" : "locked",
      actionLabel: statusRpl === "LULUS" ? "Lihat Hasil" : "Terkunci",
      href: statusRpl === "LULUS" ? "/dashboard/mahasiswa/hasil-rpl" : undefined,
      tone: "var(--md-success)",
      meta: statusRpl === "LULUS" ? "Kelulusan telah disahkan" : "Menunggu rapat pleno akhir",
    },
  ];

  const paymentItems: DownloadItem[] = acceptedPayments.length
    ? acceptedPayments.map((payment) => ({
        title: payment.jenisPembayaran,
        desc: "Kwitansi resmi yang telah divalidasi oleh Bagian Keuangan.",
        status: "available" as const,
        actionLabel: "Cetak Kwitansi",
        href: `/mahasiswa/cetak-kwitansi/${String(payment._id)}`,
        tone: "var(--md-success)",
        meta: `${formatDate(payment.tanggalBayar)} • Rp ${Number(payment.nominal || 0).toLocaleString("id-ID")}`,
      }))
    : [
        {
          title: "Riwayat Kwitansi",
          desc: "Bukti kwitansi pembayaran akan muncul setelah divalidasi.",
          status: latestPayment ? "pending" : "locked",
          actionLabel: latestPayment ? "Menunggu Validasi" : "Belum Ada",
          href: "/dashboard/mahasiswa/keuangan",
          tone: "var(--md-on-surface-variant)",
          meta: latestPayment ? `Status terbaru: ${latestPayment.statusVerifikasi}` : "Kirim konfirmasi pembayaran dahulu",
        },
      ];

  return (
    <div style={{ width: "100%", paddingBottom: 36 }}>
      <PageHero
        title="Pusat Unduhan Dokumen RPL"
        subtitle="Akses seluruh formulir resmi (F-01, F-02, F-03, F-04/F-05, F-07), surat pernyataan, sertifikat kompetensi, dan kwitansi pembayaran terverifikasi."
        tone="primary"
        rightContent={
          <Link href="/dashboard/mahasiswa" className="reksa-btn reksa-btn-secondary">
            Kembali ke Dashboard
          </Link>
        }
      />

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 w-full">
        <DownloadColumn title="Administrasi & Penilai" color="var(--md-primary)" items={adminItems} />
        <DownloadColumn title="Evaluasi Klaster" color="var(--md-success)" items={evaluationItems} />
        <DownloadColumn title="Sertifikat Lulus" color="var(--md-warning)" items={certificateItems} />
        <DownloadColumn title="Riwayat Kwitansi" color="var(--md-on-surface-variant)" items={paymentItems} />
      </div>
    </div>
  );
}

function DownloadColumn({ title, color, items }: { title: string; color: string; items: DownloadItem[] }) {
  return (
    <section style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      <div
        style={{
          padding: "10px 14px",
          borderRadius: 10,
          background: "var(--md-surface-2)",
          border: "1px solid var(--md-outline-variant)",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 8,
        }}
      >
        <h2 style={{ margin: 0, fontSize: 12, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.04em", color }}>
          {title}
        </h2>
        <span
          style={{
            fontSize: 12,
            fontWeight: 600,
            borderRadius: 6,
            padding: "1px 8px",
            background: "var(--md-surface-1)",
            border: "1px solid var(--md-outline-variant)",
            color: "var(--md-on-surface-variant)",
            whiteSpace: "nowrap",
          }}
        >
          {items.length} berkas
        </span>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        {items.map((item) => (
          <DownloadCard key={`${title}-${item.title}`} item={item} />
        ))}
      </div>
    </section>
  );
}

function DownloadCard({ item }: { item: DownloadItem }) {
  const isExternal = Boolean(item.href && !item.href.startsWith("/dashboard"));

  const badgeBg =
    item.status === "available"
      ? "var(--md-success-container)"
      : item.status === "pending"
        ? "var(--md-warning-container)"
        : "var(--md-surface-2)";
  const badgeColor =
    item.status === "available"
      ? "var(--md-success)"
      : item.status === "pending"
        ? "var(--md-warning)"
        : "var(--md-on-surface-variant)";

  const content = (
    <>
      <div style={{ display: "flex", alignItems: "flex-start", gap: 10 }}>
        <div
          style={{
            width: 34,
            height: 34,
            borderRadius: 9,
            background: badgeBg,
            color: badgeColor,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            flexShrink: 0,
            border: "1px solid var(--md-outline-variant)",
          }}
        >
          {item.status === "available" ? (
            <IconCheckCircle size={16} />
          ) : item.status === "pending" ? (
            <IconInfo size={16} />
          ) : (
            <IconLock size={14} />
          )}
        </div>

        <div style={{ minWidth: 0, flex: 1 }}>
          <h3
            style={{
              margin: 0,
              fontSize: 14,
              fontWeight: 700,
              color: item.status === "locked" ? "var(--md-on-surface-variant)" : "var(--md-on-surface)",
              lineHeight: 1.3,
            }}
          >
            {item.title}
          </h3>
          <p style={{ margin: "3px 0 0", fontSize: 12, lineHeight: 1.45, color: "var(--md-on-surface-variant)" }}>
            {item.desc}
          </p>
        </div>
      </div>

      <div
        style={{
          paddingTop: 10,
          borderTop: "1px solid var(--md-outline-variant)",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 8,
          flexWrap: "wrap",
        }}
      >
        <span style={{ fontSize: 12, fontWeight: 600, color: item.tone }}>
          {item.meta || (item.status === "available" ? "Siap diunduh" : "Belum tersedia")}
        </span>
        <span
          className={item.status === "available" ? "reksa-btn reksa-btn-primary" : "reksa-btn reksa-btn-secondary"}
          style={{ minHeight: 32, padding: "4px 12px", fontSize: 12 }}
        >
          {item.actionLabel}
        </span>
      </div>
    </>
  );

  const cardStyle = {
    padding: "14px 16px",
    borderRadius: 12,
    background: "var(--md-surface-1)",
    border: "1px solid var(--md-outline-variant)",
    display: "flex",
    flexDirection: "column" as const,
    gap: 10,
    textDecoration: "none",
    opacity: item.status === "locked" ? 0.68 : 1,
  };

  if (!item.href) {
    return <div style={{ ...cardStyle, cursor: "default" }}>{content}</div>;
  }

  if (isExternal) {
    return (
      <a href={item.href} target="_blank" rel="noreferrer" className="dashboard-menu-card" style={cardStyle}>
        {content}
      </a>
    );
  }

  return (
    <Link href={item.href} className="dashboard-menu-card" style={cardStyle}>
      {content}
    </Link>
  );
}

function formatDate(value: Date) {
  return new Intl.DateTimeFormat("id-ID", { day: "2-digit", month: "short", year: "numeric" }).format(value);
}
