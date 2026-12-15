import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { dashboardByRole } from "@/lib/roles";
import { RegisterForm } from "./RegisterForm";
import { ThemeSelector } from "@/components/theme/ThemeSelector";

export default async function RegisterPage() {
  const session = await getSession();

  if (session) {
    redirect(dashboardByRole[session.role]);
  }

  return (
    <main className="auth-page auth-page-register">
      {/* Top Utility Navigation */}
      <nav className="auth-nav">
        <Link href="/" className="auth-back-link" title="Kembali ke Halaman Utama">
          <span>←</span>
          <span>Kembali ke Beranda</span>
        </Link>
        <ThemeSelector />
      </nav>

      {/* Main Auth Shell */}
      <div className="auth-shell">
        {/* Left Side: Practical Preparation Checklist & Post-Signup Steps */}
        <section
          className="auth-intro"
          aria-label="Panduan Persiapan Pendaftaran RPL"
          style={{
            padding: "24px 28px",
            minHeight: "unset",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            gap: 14,
          }}
        >
          {/* Header Brand & Short Practical Intro */}
          <div>
            <Link href="/" className="auth-brand" aria-label="Beranda REKSA STIMI">
              <div className="auth-logo-box" style={{ width: 44, height: 44, borderRadius: 12 }}>
                <img src="/logo_stimi.png" alt="Logo STIMI YAPMI Makassar" style={{ width: 34, height: 34, objectFit: "contain" }} />
              </div>
              <div className="auth-logo-box" style={{ width: 44, height: 44, borderRadius: 12 }}>
                <img src="/icon-logo-reksa.png" alt="Logo REKSA STIMI" style={{ width: 34, height: 34, objectFit: "contain" }} />
              </div>
              <div className="auth-brand-text">
                <div className="auth-brand-title" style={{ fontSize: 20 }}>
                  <span>REKSA</span>
                  <span>STIMI</span>
                </div>
                <span className="auth-brand-sub" style={{ fontSize: 10 }}>STIMI YAPMI MAKASSAR</span>
              </div>
            </Link>

            <div style={{ marginTop: 16 }}>
              <h1 style={{ fontSize: "clamp(20px, 2.2vw, 24px)", lineHeight: 1.25, margin: "0 0 8px 0", fontWeight: 800 }}>
                Yang Perlu Disiapkan untuk Mendaftar
              </h1>
              <p style={{ fontSize: 12.5, lineHeight: 1.6, color: "var(--md-on-surface-variant)", margin: 0, fontWeight: 500 }}>
                Pengisian akun awal hanya membutuhkan sekitar 1 menit. Setelah menekan tombol daftar, Anda akan otomatis masuk ke halaman konfirmasi pembayaran pendaftaran.
              </p>
            </div>
          </div>

          {/* Dokumen Administrasi */}
          <div
            style={{
              background: "var(--md-surface-1)",
              border: "1px solid var(--md-outline-variant)",
              borderRadius: 14,
              padding: "14px 16px",
            }}
          >
            <div style={{ marginBottom: 8 }}>
              <h2 style={{ fontSize: 13.5, fontWeight: 800, color: "var(--md-on-surface)", margin: 0 }}>
                1. Berkas Identitas &amp; Pendidikan
              </h2>
              <p style={{ fontSize: 11.5, color: "var(--md-on-surface-variant)", margin: "3px 0 0 0", lineHeight: 1.45 }}>
                Disiapkan dalam format foto/scan (JPG/PNG/PDF) untuk diunggah setelah akun aktif:
              </p>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "7px 12px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, color: "var(--md-on-surface)" }}>
                <span style={{ color: "var(--md-primary)", fontWeight: 900 }}>•</span>
                <span>KTP Asli</span>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, color: "var(--md-on-surface)" }}>
                <span style={{ color: "var(--md-primary)", fontWeight: 900 }}>•</span>
                <span>Kartu Keluarga (KK)</span>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, color: "var(--md-on-surface)" }}>
                <span style={{ color: "var(--md-primary)", fontWeight: 900 }}>•</span>
                <span>Akta Kelahiran</span>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, color: "var(--md-on-surface)" }}>
                <span style={{ color: "var(--md-primary)", fontWeight: 900 }}>•</span>
                <span>Ijazah SMA/SMK/D3</span>
              </div>
            </div>
          </div>

          {/* Bukti Kerja & Alur Setelah Daftar */}
          <div
            style={{
              background: "var(--md-surface-2)",
              padding: "14px 16px",
              borderRadius: 14,
              border: "1px solid var(--md-outline-variant)",
            }}
          >
            <h2 style={{ fontSize: 13.5, fontWeight: 800, color: "var(--md-on-surface)", margin: "0 0 8px 0" }}>
              2. Alur Setelah Akun Dibuat
            </h2>

            <div style={{ display: "grid", gap: 8 }}>
              <div style={{ display: "flex", alignItems: "flex-start", gap: 9 }}>
                <span
                  style={{
                    width: 22,
                    height: 22,
                    borderRadius: "50%",
                    background: "var(--md-primary)",
                    color: "var(--md-on-primary)",
                    fontSize: 11,
                    fontWeight: 900,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    flexShrink: 0,
                    marginTop: 1,
                  }}
                >
                  1
                </span>
                <div style={{ fontSize: 12, color: "var(--md-on-surface)", lineHeight: 1.45 }}>
                  <strong>Unggah Bukti Pembayaran:</strong> Lakukan transfer biaya pendaftaran dan unggah buktinya untuk verifikasi Admin Keuangan (1-24 jam kerja).
                </div>
              </div>

              <div style={{ display: "flex", alignItems: "flex-start", gap: 9 }}>
                <span
                  style={{
                    width: 22,
                    height: 22,
                    borderRadius: "50%",
                    background: "var(--md-primary-container)",
                    color: "var(--md-on-primary-container)",
                    fontSize: 11,
                    fontWeight: 900,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    flexShrink: 0,
                    marginTop: 1,
                  }}
                >
                  2
                </span>
                <div style={{ fontSize: 12, color: "var(--md-on-surface)", lineHeight: 1.45 }}>
                  <strong>Lengkapi Biodata &amp; Berkas:</strong> Unggah KTP, KK, Akta, dan Ijazah terakhir pada menu Biodata Mahasiswa.
                </div>
              </div>

              <div style={{ display: "flex", alignItems: "flex-start", gap: 9 }}>
                <span
                  style={{
                    width: 22,
                    height: 22,
                    borderRadius: "50%",
                    background: "var(--md-surface-1)",
                    border: "1.5px solid var(--md-outline-variant)",
                    color: "var(--md-on-surface)",
                    fontSize: 11,
                    fontWeight: 900,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    flexShrink: 0,
                    marginTop: 1,
                  }}
                >
                  3
                </span>
                <div style={{ fontSize: 12, color: "var(--md-on-surface)", lineHeight: 1.45 }}>
                  <strong>Siapkan Bukti Kerja atau Ikuti LMS:</strong> Surat keterangan kerja, SK jabatan, atau sertifikat pelatihan (bisa dilengkapi lewat modul LMS klaster jika berkas lama tercecer).
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Right Side: Form Registrasi */}
        <section
          className="auth-card"
          aria-label="Form registrasi mahasiswa baru"
          style={{
            padding: "24px 28px",
            minHeight: "unset",
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
          }}
        >
          <div className="auth-card-heading" style={{ marginBottom: 12, paddingBottom: 10 }}>
            <h2 style={{ fontSize: 22, margin: "0 0 4px 0" }}>Buat Akun Calon Mahasiswa RPL</h2>
            <p style={{ fontSize: 12, margin: 0 }}>Pilih konsentrasi studi dan lengkapi data awal Anda.</p>
          </div>

          <RegisterForm />

          <div className="auth-switch" style={{ marginTop: 12, paddingTop: 10, fontSize: 12.5 }}>
            Sudah memiliki akun? <Link href="/login">Masuk di sini →</Link>
          </div>
        </section>
      </div>

      {/* Footer */}
      <footer className="auth-footer" style={{ marginTop: 8, fontSize: 11 }}>
        <p>© 2026 STIMI YAPMI Makassar · Sistem Rekognisi Pembelajaran Lampau (RPL Tipe A)</p>
      </footer>
    </main>
  );
}
