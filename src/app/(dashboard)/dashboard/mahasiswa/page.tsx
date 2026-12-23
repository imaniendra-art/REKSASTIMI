import { getSession } from "@/lib/session";
import { connectMongoDB } from "@/lib/mongodb";
import { workflowSteps } from "@/lib/dashboard-data";
import Link from "next/link";
import { hasCompletedAllClaimedAssessments, syncProfileToEvaluasiAsesorWhenF03Complete } from "@/lib/assessment-progress";
import { ApplicantProfile } from "@/models/ApplicantProfile";
import { getOrCreateApplicantProfile } from "@/lib/applicant-profile";
import { getFinanceSettings } from "@/lib/finance-settings";
import { redirect } from "next/navigation";
import { PageHero } from "@/components/dashboard/UIComponents";
import { SectionHeading, StatCard } from "@/components/dashboard/SirestiCards";
import {
  IconAlertTriangle,
  IconArrowRight,
  IconBarChart,
  IconCheckCircle,
  IconChevronRight,
  IconClipboardCheck,
  IconFileText,
  IconInfo,
  IconLock,
  IconScale,
  IconWallet,
} from "@/components/dashboard/DashboardIcons";

export default async function MahasiswaDashboardPage() {
  const session = await getSession();

  if (!session || session.role !== "mahasiswa") {
    redirect("/login");
  }

  const [{ profile, hasAcceptedPayment, hasPendingPayment }, financeSettings] = await Promise.all([
    getOrCreateApplicantProfile(session),
    getFinanceSettings(),
  ]);

  let currentStatus = profile.statusRpl || (hasAcceptedPayment ? "LENGKAPI_CV" : "PENDAFTARAN");
  const registrationNumber = profile.registrationNumber || profile.noPendaftar || "Belum Ada";
  const periodName = profile.periodName || profile.periode || "2025/2026 Ganjil";
  const concentration = profile.concentration || "Manajemen";
  const studentName = profile.identity?.fullName || session?.name || session?.username || "Mahasiswa RPL";

  const identity = (profile.identity || {}) as Record<string, string | undefined>;
  const contact = (profile.contact || {}) as Record<string, string | undefined>;
  const documents = (profile.documents || []) as Array<{ type?: string; fileUrl?: string }>;

  const requiredIdentityFilled =
    Boolean(identity.fullName?.trim()) &&
    Boolean(identity.placeOfBirth?.trim()) &&
    Boolean(identity.dateOfBirth) &&
    Boolean(identity.gender) &&
    Boolean(identity.religion?.trim()) &&
    Boolean(identity.motherName?.trim()) &&
    Boolean(identity.citizenship?.trim()) &&
    Boolean(identity.nik?.trim() && identity.nik.trim().length === 16) &&
    Boolean(identity.nisn?.trim() && identity.nisn.trim().length === 10);

  const requiredContactFilled =
    Boolean(contact.address?.trim()) &&
    Boolean(contact.village?.trim()) &&
    Boolean(contact.district?.trim()) &&
    Boolean(contact.email?.trim()) &&
    Boolean(contact.phone?.trim());

  const uploadedDocTypes = documents
    .filter((d) => d.fileUrl && d.fileUrl.trim().length > 0)
    .map((d) => d.type);

  const hasCoreLegalDocs = ["ktp", "kk", "akta", "ijazah"].every((type) => uploadedDocTypes.includes(type));
  const isBiodataComplete = requiredIdentityFilled && requiredContactFilled && hasCoreLegalDocs;
  const f01Approved = Boolean(profile.progress?.f01Approved);

  if (currentStatus === "ASESMEN_KOMPETENSI" && !["SUBMITTED", "DINILAI", "SELESAI"].includes(String(profile.progress?.f03Status || ""))) {
    currentStatus = "EVALUASI_F03";
    await ApplicantProfile.updateOne(
      { userId: session.id },
      { $set: { statusRpl: "EVALUASI_F03" } }
    );
  }

  const [advancedToAsesor, allAssessmentsCompleted] = await Promise.all([
    currentStatus === "EVALUASI_F03"
      ? syncProfileToEvaluasiAsesorWhenF03Complete(session.id)
      : Promise.resolve(false),
    hasCompletedAllClaimedAssessments(session.id),
  ]);
  if (advancedToAsesor) {
    currentStatus = "EVALUASI_ASESOR";
  }

  const normalizedStatus = currentStatus.replace(/_/g, " ").replace("ASESOR", "PENILAI");
  let currentIndex = workflowSteps.indexOf(normalizedStatus as (typeof workflowSteps)[number]);
  if (currentIndex === -1) currentIndex = hasAcceptedPayment ? 2 : 1;
  if (currentIndex === 0) currentIndex = hasAcceptedPayment ? 2 : 1;
  if (currentIndex === 1 && hasAcceptedPayment) currentIndex = 2;

  const isPaymentLocked = !hasAcceptedPayment;
  const doneCount = workflowSteps.filter((step, idx) =>
    step === "ASESMEN KOMPETENSI" ? allAssessmentsCompleted : idx < currentIndex
  ).length;
  const totalCount = workflowSteps.length;
  const progressPct = Math.round((doneCount / totalCount) * 100);
  const displayStatus =
    currentStatus === "PENDAFTARAN"
      ? "PENDAFTARAN AKUN"
      : currentStatus === "ASESMEN_F02"
        ? "FORM F01 & F02"
        : currentStatus.replace(/_/g, " ");

  const menu = [
    {
      title: "Administrasi Keuangan",
      desc: "Tagihan pendaftaran dan unggah bukti pembayaran serta 4 berkas.",
      lock: false,
      href: "/dashboard/mahasiswa/keuangan",
      icon: <IconWallet size={17} />,
    },
    {
      title: "Biodata Pribadi",
      desc: "Data diri, orang tua, dan sinkronisasi PDDIKTI.",
      lock: isPaymentLocked,
      href: "/dashboard/mahasiswa/biodata",
      icon: <IconClipboardCheck size={17} />,
    },
    {
      title: "CV Riwayat Hidup (F-07)",
      desc: "Pengalaman kerja, pendidikan, dan sertifikasi.",
      lock: isPaymentLocked || currentIndex < 2,
      href: "/dashboard/mahasiswa/cv",
      icon: <IconFileText size={17} />,
    },
    {
      title: "Pemilihan Mata Kuliah (F-02)",
      desc: "Pemilihan mata kuliah konversi dan transfer SKS.",
      lock: isPaymentLocked || currentIndex < 3,
      href: "/dashboard/mahasiswa/f02",
      icon: <IconFileText size={17} />,
    },
    {
      title: "Evaluasi Diri Portofolio (F-03)",
      desc: "Evaluasi diri dan unggah portofolio bukti VATM.",
      lock: isPaymentLocked || currentIndex < 4,
      href: "/dashboard/mahasiswa/f03",
      icon: <IconScale size={17} />,
    },
    {
      title: "Test Kompetensi Mandiri (LMS)",
      desc: "Disarankan: belajar ulang & uji kemampuan untuk sertifikat poin tambahan F-03.",
      lock: isPaymentLocked || currentIndex < 4,
      href: "/dashboard/mahasiswa/asesmen",
      icon: <IconBarChart size={17} />,
    },
  ];

  const stepNotes: Record<string, string> = {
    PENDAFTARAN: "Pendaftaran akun awal selesai.",
    "LENGKAPI CV": "Wajib melengkapi Biodata & CV.",
    PEMBAYARAN: "Verifikasi tagihan registrasi.",
    "ASESMEN F02": "Setujui F01 dan pilih mata kuliah RPL.",
    "EVALUASI F03": "Isi evaluasi diri & unggah bukti portofolio.",
    "ASESMEN KOMPETENSI": "Disarankan untuk tambah poin & sertifikat F-03.",
    "EVALUASI PENILAI": "Proses penilaian oleh penilai.",
    "KONFIRMASI HASIL": "Tinjau hasil asesmen penilai.",
    "SIAP PLENO": "Menunggu pengesahan akademik.",
    LULUS: "Proses RPL telah selesai.",
  };

  const nextStepHref = !hasAcceptedPayment
    ? "/dashboard/mahasiswa/keuangan"
    : currentIndex === 2
      ? isBiodataComplete
        ? "/dashboard/mahasiswa/cv"
        : "/dashboard/mahasiswa/biodata"
      : currentIndex === 3
        ? f01Approved
          ? "/dashboard/mahasiswa/f02"
          : "/dashboard/mahasiswa/f01"
        : currentIndex === 4 || currentIndex === 5
          ? "/dashboard/mahasiswa/f03"
          : "/dashboard/mahasiswa/hasil-rpl";

  const nextStepLabel = !hasAcceptedPayment
    ? "Buka Keuangan"
    : !isBiodataComplete
      ? "Lengkapi Biodata Diri"
      : currentIndex === 2
        ? "Lanjut ke CV (F-07)"
        : currentIndex === 3
          ? f01Approved
            ? "Lanjut ke Form F-02"
            : "Buka Form F-01"
          : currentIndex === 4 || currentIndex === 5
            ? "Lanjut ke Form F-03"
            : "Buka Menu Terkait";

  return (
    <div style={{ width: "100%", paddingBottom: 24 }}>
      {/* 1. Institutional Campus Hero */}
      <PageHero
        variant="campus"
        title={`Selamat datang, ${studentName}`}
        subtitle="Sistem Rekognisi Pembelajaran Lampau (RPL) Tipe A STIMI YAPMI Makassar. Pantau tahapan pendaftaran, evaluasi kompetensi, dan pengakuan konversi SKS Anda."
        rightContent={
          <>
            <Link href="/dashboard/mahasiswa/petunjuk" className="reksa-btn reksa-btn-secondary">
              Panduan Prosedur
            </Link>
            <Link href="/dashboard/mahasiswa/download" className="reksa-btn reksa-btn-primary">
              Pusat Download
            </Link>
          </>
        }
      />

      {/* 2. Key Identity Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 w-full" style={{ marginBottom: 20 }}>
        <StatCard
          label="Nomor Registrasi"
          value={registrationNumber}
          note="Identitas resmi pendaftar RPL"
          tone="primary"
          isTextValue
        />
        <StatCard
          label="Program & Peminatan"
          value={`S1 Manajemen (${concentration})`}
          note="Program studi pilihan"
          tone="info"
          isTextValue
        />
        <StatCard
          label="Periode Akademik"
          value={periodName}
          note="Batch pendaftaran berjalan"
          tone="secondary"
          isTextValue
        />
        <StatCard
          label="Status Berjalan"
          value={displayStatus}
          note={`Tahap ${currentIndex + 1} dari ${totalCount} (${progressPct}%)`}
          tone={hasAcceptedPayment ? "success" : "warning"}
          isTextValue
        />
      </div>

      {/* 3. Priority Action Banner */}
      {hasAcceptedPayment && !isBiodataComplete && (
        <section
          style={{
            borderRadius: 12,
            background: "var(--md-surface-1)",
            border: "1px solid var(--md-outline-variant)",
            padding: "20px 24px",
            marginBottom: 24,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: 16,
          }}
        >
          <div style={{ flex: 1, minWidth: 260 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 6, color: "var(--md-primary)" }}>
              <IconClipboardCheck size={16} />
              <span style={{ fontSize: 12, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em" }}>
                Langkah Utama Saat Ini
              </span>
            </div>
            <h2 style={{ fontSize: 16, fontWeight: 700, color: "var(--md-on-surface)", margin: 0 }}>
              Pembayaran Terverifikasi — Lengkapi Formulir Biodata Resmi
            </h2>
            <p style={{ fontSize: 14, color: "var(--md-on-surface-variant)", margin: "6px 0 0", lineHeight: 1.55 }}>
              Pembayaran Anda telah disetujui. Silakan lengkapi data diri pokok (NIK, NISN, alamat domisili) dan berkas pendukung untuk membuka modul CV Riwayat Hidup (F-07).
            </p>
          </div>
          <Link href="/dashboard/mahasiswa/biodata" className="reksa-btn reksa-btn-primary" style={{ whiteSpace: "nowrap" }}>
            <span>Isi Biodata Sekarang</span>
            <IconArrowRight size={15} />
          </Link>
        </section>
      )}

      {!hasAcceptedPayment && (
        <section style={{ marginBottom: 24 }}>
          {hasPendingPayment ? (
            <div
              style={{
                borderRadius: 12,
                background: "var(--md-surface-1)",
                border: "1px solid var(--md-outline-variant)",
                overflow: "hidden",
              }}
            >
              <div
                style={{
                  padding: "20px 24px",
                  background: "var(--md-warning-container)",
                  borderBottom: "1px solid var(--md-outline-variant)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  flexWrap: "wrap",
                  gap: 16,
                }}
              >
                <div style={{ flex: 1, minWidth: 260 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 6, color: "var(--md-warning)" }}>
                    <IconInfo size={16} />
                    <span style={{ fontSize: 12, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em" }}>
                      Menunggu Verifikasi Keuangan
                    </span>
                  </div>
                  <h2 style={{ fontSize: 16, fontWeight: 700, color: "var(--md-on-surface)", margin: 0 }}>
                    Bukti Pembayaran & 4 Berkas Legalitas Sedang Diperiksa
                  </h2>
                  <p style={{ fontSize: 14, color: "var(--md-on-surface-variant)", margin: "6px 0 0", lineHeight: 1.55 }}>
                    Bagian Keuangan STIMI YAPMI Makassar sedang memvalidasi transfer pendaftaran dan berkas (KTP, KK, Akta Lahir, Ijazah SMA). Estimasi 1–24 jam kerja.
                  </p>
                </div>

                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  <a
                    href="https://wa.me/6285174489071?text=Halo%20Pak%20Riswan%20(Keuangan%20STIMI),%20saya%20sudah%20mengunggah%20bukti%20bayar%20pendaftaran%20RPL%20mohon%20diverifikasi."
                    target="_blank"
                    rel="noopener noreferrer"
                    className="reksa-btn"
                    style={{
                      background: "#15803d",
                      color: "#ffffff",
                      borderColor: "#15803d",
                      whiteSpace: "nowrap",
                    }}
                  >
                    Konfirmasi via WhatsApp
                  </a>
                  <Link href="/dashboard/mahasiswa/keuangan" className="reksa-btn reksa-btn-secondary">
                    Histori Tagihan
                  </Link>
                </div>
              </div>

              <div style={{ padding: "20px 24px" }}>
                <h3 style={{ fontSize: 14, fontWeight: 700, color: "var(--md-on-surface)", margin: "0 0 4px" }}>
                  Sambil Menunggu: Peta Konsentrasi RPL
                </h3>
                <p style={{ fontSize: 13, color: "var(--md-on-surface-variant)", lineHeight: 1.5, margin: "0 0 14px" }}>
                  Fitur akademik (Biodata, CV, F02, Tes Mandiri, dan F03) akan terbuka otomatis setelah verifikasi selesai.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {[
                    { title: "Manajemen SDM", matkul: "4 MK • 12 SKS", desc: "Manajemen SDM, Perilaku Organisasi, Pelatihan Karir & Hubungan Industrial." },
                    { title: "Manajemen Pemasaran", matkul: "4 MK • 12 SKS", desc: "Manajemen Pemasaran, Riset Pasar, Digital Marketing & Manajemen Penjualan." },
                    { title: "Manajemen Keuangan", matkul: "4 MK • 12 SKS", desc: "Dasar Keuangan, Analisis Laporan Keuangan, Pajak Bisnis & Investasi." },
                    { title: "Pengembangan Bisnis", matkul: "4 MK • 12 SKS", desc: "Kewirausahaan Mandiri, Business Plan, Pengantar Manajemen & Operasional." },
                  ].map((teaser) => (
                    <div
                      key={teaser.title}
                      style={{
                        padding: "14px 16px",
                        borderRadius: 10,
                        background: "var(--md-surface-2)",
                        border: "1px solid var(--md-outline-variant)",
                      }}
                    >
                      <p style={{ fontSize: 12, fontWeight: 700, color: "var(--md-primary)", margin: "0 0 4px" }}>
                        {teaser.matkul}
                      </p>
                      <h4 style={{ fontSize: 14, fontWeight: 700, color: "var(--md-on-surface)", margin: "0 0 4px" }}>
                        {teaser.title}
                      </h4>
                      <p style={{ fontSize: 13, color: "var(--md-on-surface-variant)", lineHeight: 1.45, margin: 0 }}>
                        {teaser.desc}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div
              style={{
                borderRadius: 12,
                background: "var(--md-surface-1)",
                border: "1px solid var(--md-outline-variant)",
                padding: "20px 24px",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                flexWrap: "wrap",
                gap: 16,
              }}
            >
              <div style={{ flex: 1, minWidth: 260 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 6, color: "var(--md-error)" }}>
                  <IconAlertTriangle size={16} />
                  <span style={{ fontSize: 12, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em" }}>
                    Langkah Wajib Pertama
                  </span>
                </div>
                <h2 style={{ fontSize: 16, fontWeight: 700, color: "var(--md-on-surface)", margin: 0 }}>
                  Selesaikan Pembayaran Pendaftaran & Unggah 4 Berkas Legalitas
                </h2>
                <p style={{ fontSize: 14, color: "var(--md-on-surface-variant)", margin: "6px 0 0", lineHeight: 1.55 }}>
                  Untuk membuka seluruh akses akademik (Biodata, CV, Form F02, Tes Mandiri, dan Portofolio F03), silakan transfer biaya pendaftaran dan lengkapi foto KTP, KK, Akta Lahir, dan Ijazah SMA/Sederajat.
                </p>
                <div style={{ marginTop: 12, display: "flex", flexWrap: "wrap", gap: 10, fontSize: 13, color: "var(--md-on-surface)" }}>
                  <div style={{ padding: "6px 12px", borderRadius: 8, background: "var(--md-surface-2)", border: "1px solid var(--md-outline-variant)" }}>
                    Biaya Pendaftaran: <strong>Rp {financeSettings.registrationFee.toLocaleString("id-ID")}</strong>
                  </div>
                  <div style={{ padding: "6px 12px", borderRadius: 8, background: "var(--md-surface-2)", border: "1px solid var(--md-outline-variant)" }}>
                    {financeSettings.bankName}: <strong>{financeSettings.accountNumber}</strong> a.n. {financeSettings.accountHolder}
                  </div>
                </div>
              </div>

              <Link href="/dashboard/mahasiswa/keuangan" className="reksa-btn reksa-btn-primary" style={{ whiteSpace: "nowrap" }}>
                <span>Unggah Bukti Bayar & Berkas</span>
                <IconArrowRight size={15} />
              </Link>
            </div>
          )}
        </section>
      )}

      {/* 4. RPL Journey Tracker (10 Steps) */}
      <section style={{ marginBottom: 26 }}>
        <SectionHeading
          title="Perjalanan Tahapan RPL Tipe A"
          subtitle={`Tahap ke-${currentIndex + 1} dari ${totalCount} tahapan — ${displayStatus} (${progressPct}% selesai)`}
        />

        <div
          style={{
            borderRadius: 12,
            padding: "20px 22px",
            background: "var(--md-surface-1)",
            border: "1px solid var(--md-outline-variant)",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, marginBottom: 10, flexWrap: "wrap" }}>
            <span style={{ fontSize: 13, fontWeight: 600, color: "var(--md-on-surface-variant)" }}>
              Progres Keseluruhan
            </span>
            <span
              style={{
                padding: "3px 10px",
                borderRadius: 6,
                background: "var(--md-primary-container)",
                color: "var(--md-on-primary-container)",
                fontWeight: 700,
                fontSize: 13,
                fontVariantNumeric: "tabular-nums",
              }}
            >
              {progressPct}% Selesai
            </span>
          </div>

          <div
            style={{
              background: "var(--md-outline-variant)",
              borderRadius: 6,
              height: 8,
              overflow: "hidden",
              marginBottom: 18,
            }}
          >
            <div
              style={{
                width: `${progressPct}%`,
                height: "100%",
                background: "var(--md-primary)",
                borderRadius: 6,
              }}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
            {workflowSteps.map((step, idx) => {
              const isOptionalLms = step === "ASESMEN KOMPETENSI";
              const done = isOptionalLms ? allAssessmentsCompleted : idx < currentIndex;
              const active = isOptionalLms ? false : idx === currentIndex;
              const recommended = isOptionalLms && !allAssessmentsCompleted && currentIndex >= 4;
              const stepName =
                step === "PENDAFTARAN"
                  ? "Pendaftaran Akun"
                  : step === "ASESMEN F02"
                    ? "Form F01 & F02"
                    : step === "ASESMEN KOMPETENSI"
                      ? "Test Kompetensi (LMS)"
                      : step.replace(/_/g, " ");

              return (
                <div
                  key={step}
                  style={{
                    padding: "12px 14px",
                    borderRadius: 10,
                    background: active
                      ? "var(--md-primary-container)"
                      : done
                        ? "var(--md-success-container)"
                        : "var(--md-surface-2)",
                    border: active
                      ? "1.5px solid var(--md-primary)"
                      : done
                        ? "1px solid color-mix(in srgb, var(--md-success) 35%, transparent)"
                        : "1px solid var(--md-outline-variant)",
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "space-between",
                    gap: 8,
                    minHeight: 96,
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                    <span
                      style={{
                        fontSize: 12,
                        fontWeight: 700,
                        fontVariantNumeric: "tabular-nums",
                        color: active ? "var(--md-on-primary-container)" : done ? "var(--md-success)" : "var(--md-on-surface-variant)",
                      }}
                    >
                      Tahap {idx + 1}
                    </span>
                    {done ? (
                      <span style={{ color: "var(--md-success)", display: "flex" }}>
                        <IconCheckCircle size={15} />
                      </span>
                    ) : active ? (
                      <span
                        style={{
                          fontSize: 12,
                          fontWeight: 700,
                          color: "var(--md-primary)",
                        }}
                      >
                        Aktif
                      </span>
                    ) : recommended ? (
                      <span
                        style={{
                          fontSize: 11,
                          fontWeight: 700,
                          color: "var(--md-primary)",
                        }}
                      >
                        Disarankan
                      </span>
                    ) : null}
                  </div>

                  <div>
                    <p
                      style={{
                        fontSize: 13,
                        fontWeight: 700,
                        textTransform: "uppercase",
                        letterSpacing: "0.02em",
                        lineHeight: 1.3,
                        margin: "0 0 2px",
                        color: active ? "var(--md-on-primary-container)" : "var(--md-on-surface)",
                      }}
                    >
                      {stepName}
                    </p>
                    <p style={{ fontSize: 12, lineHeight: 1.4, margin: 0, color: "var(--md-on-surface-variant)" }}>
                      {stepNotes[step] || "Tahapan proses RPL."}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>

          <div
            style={{
              marginTop: 18,
              paddingTop: 16,
              borderTop: "1px solid var(--md-outline-variant)",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              flexWrap: "wrap",
              gap: 12,
            }}
          >
            <div style={{ flex: 1, minWidth: 240 }}>
              <p style={{ fontSize: 12, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.04em", color: "var(--md-primary)", margin: 0 }}>
                Tindak Lanjut Anda
              </p>
              <p style={{ fontSize: 14, fontWeight: 600, color: "var(--md-on-surface)", margin: "2px 0 0" }}>
                {!hasAcceptedPayment
                  ? hasPendingPayment
                    ? "Menunggu verifikasi bukti transfer dan 4 berkas legalitas dari bagian keuangan."
                    : "Unggah bukti pembayaran registrasi untuk membuka modul akademik."
                  : currentIndex === 2
                    ? isBiodataComplete
                      ? "Biodata lengkap. Lanjutkan melengkapi CV Riwayat Hidup (F-07)."
                      : "Silakan lengkapi Biodata Resmi dan unggah berkas pendukung."
                    : currentIndex === 3
                      ? f01Approved
                        ? "Form F-01 telah disetujui. Pilih mata kuliah yang ingin dikonversi melalui Form F-02."
                        : "Baca dan setujui Formulir Petunjuk Pemohon (F-01) terlebih dahulu sebelum mengisi Form F-02."
                      : currentIndex === 4 || currentIndex === 5
                        ? "Isi evaluasi diri dan unggah portofolio bukti pada Form F-03. Anda juga disarankan mengikuti Test Kompetensi (LMS) untuk mendapatkan sertifikat & poin tambahan."
                        : "Pantau perkembangan evaluasi penilai atau konfirmasi hasil."}
              </p>
            </div>

            <Link href={nextStepHref} className="reksa-btn reksa-btn-primary" style={{ whiteSpace: "nowrap" }}>
              <span>{nextStepLabel}</span>
              <IconArrowRight size={15} />
            </Link>
          </div>
        </div>
      </section>

      {/* 5. Main Service Cards */}
      <section style={{ marginBottom: 26 }}>
        <SectionHeading
          title="Menu Layanan Mandiri"
          subtitle="Akses modul administrasi, formulir RPL, asesmen kompetensi, dan portofolio."
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3.5 w-full">
          {menu.map((item) => (
            <Link
              key={item.title}
              href={item.lock ? (!hasAcceptedPayment ? "/dashboard/mahasiswa/keuangan" : "/dashboard/mahasiswa/biodata") : item.href}
              className="dashboard-menu-card"
              style={{
                borderRadius: 12,
                background: "var(--md-surface-1)",
                border: "1px solid var(--md-outline-variant)",
                padding: "16px 18px",
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
                gap: 14,
                opacity: item.lock ? 0.65 : 1,
                textDecoration: "none",
              }}
            >
              <div style={{ display: "flex", alignItems: "flex-start", gap: 12 }}>
                <div
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: 9,
                    background: item.lock ? "var(--md-surface-2)" : "var(--md-primary-container)",
                    color: item.lock ? "var(--md-on-surface-variant)" : "var(--md-on-primary-container)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    flexShrink: 0,
                  }}
                >
                  {item.icon}
                </div>
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
                    <h3 style={{ fontSize: 14, fontWeight: 700, color: "var(--md-on-surface)", margin: 0, lineHeight: 1.3 }}>
                      {item.title}
                    </h3>
                    <span
                      style={{
                        fontSize: 12,
                        fontWeight: 600,
                        padding: "2px 8px",
                        borderRadius: 6,
                        background: item.lock ? "var(--md-surface-2)" : "var(--md-success-container)",
                        color: item.lock ? "var(--md-on-surface-variant)" : "var(--md-success)",
                        whiteSpace: "nowrap",
                        flexShrink: 0,
                      }}
                    >
                      {item.lock ? "Terkunci" : "Tersedia"}
                    </span>
                  </div>
                  <p style={{ fontSize: 13, color: "var(--md-on-surface-variant)", lineHeight: 1.45, margin: "4px 0 0" }}>
                    {item.lock
                      ? !hasAcceptedPayment
                        ? "Selesaikan pembayaran pendaftaran terlebih dahulu."
                        : "Selesaikan pengisian Biodata Pribadi terlebih dahulu."
                      : item.desc}
                  </p>
                </div>
              </div>

              <div
                style={{
                  paddingTop: 12,
                  borderTop: "1px solid var(--md-outline-variant)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  fontSize: 13,
                  fontWeight: 600,
                  color: item.lock ? "var(--md-on-surface-variant)" : "var(--md-primary)",
                }}
              >
                <span>{item.lock ? (!hasAcceptedPayment ? "Buka Administrasi Keuangan" : "Isi Biodata Dulu") : "Akses Layanan"}</span>
                {item.lock ? <IconLock size={14} /> : <IconChevronRight size={15} />}
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* 6. Quick Access: Hasil & Download */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-3.5 w-full">
        <Link
          href="/dashboard/mahasiswa/hasil-rpl"
          className="dashboard-menu-card"
          style={{
            borderRadius: 12,
            padding: "18px 20px",
            background: "var(--md-surface-1)",
            border: "1px solid var(--md-outline-variant)",
            textDecoration: "none",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
          }}
        >
          <div>
            <h3 style={{ fontSize: 14, fontWeight: 700, color: "var(--md-on-surface)", margin: 0 }}>
              Draf & Hasil Konversi RPL
            </h3>
            <p style={{ fontSize: 13, color: "var(--md-on-surface-variant)", margin: "4px 0 0" }}>
              Cek konfirmasi SKS diakui dan pengajuan sanggahan resmi.
            </p>
          </div>
          <span style={{ color: "var(--md-primary)", display: "flex", flexShrink: 0 }}>
            <IconArrowRight size={18} />
          </span>
        </Link>

        <Link
          href="/dashboard/mahasiswa/download"
          className="dashboard-menu-card"
          style={{
            borderRadius: 12,
            padding: "18px 20px",
            background: "var(--md-surface-1)",
            border: "1px solid var(--md-outline-variant)",
            textDecoration: "none",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
          }}
        >
          <div>
            <h3 style={{ fontSize: 14, fontWeight: 700, color: "var(--md-on-surface)", margin: 0 }}>
              Pusat Unduh Dokumen
            </h3>
            <p style={{ fontSize: 13, color: "var(--md-on-surface-variant)", margin: "4px 0 0" }}>
              Unduh formulir resmi F01, F02, F03, F07, kwitansi, dan surat sanggahan.
            </p>
          </div>
          <span style={{ color: "var(--md-primary)", display: "flex", flexShrink: 0 }}>
            <IconArrowRight size={18} />
          </span>
        </Link>
      </section>
    </div>
  );
}
