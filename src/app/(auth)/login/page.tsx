import Link from "next/link";
import { redirect } from "next/navigation";
import { dashboardByRole } from "@/lib/roles";
import { getSession } from "@/lib/session";
import { LoginForm } from "./LoginForm";
import { ThemeSelector } from "@/components/theme/ThemeSelector";

export default async function LoginPage() {
  const session = await getSession();

  if (session) {
    redirect(dashboardByRole[session.role]);
  }

  return (
    <main className="auth-page">
      {/* Top Utility Navigation */}
      <nav className="auth-nav">
        <Link href="/" className="auth-back-link" title="Kembali ke Halaman Utama">
          <span>←</span>
          <span>Kembali ke Beranda</span>
        </Link>
        <ThemeSelector />
      </nav>

      {/* Main Auth Shell */}
      <div className="auth-shell" style={{ gridTemplateColumns: "minmax(0, 1fr) minmax(0, 1fr)", alignItems: "stretch" }}>
        {/* Left Side: Portal Access Overview */}
        <section
          className="auth-intro"
          aria-label="Informasi Portal REKSA STIMI"
          style={{ padding: "32px 30px", justifyContent: "space-between", gap: 20 }}
        >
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

            <div style={{ marginTop: 20 }}>
              <h1 style={{ fontSize: "clamp(22px, 2.4vw, 28px)", lineHeight: 1.25, margin: "0 0 8px 0", fontWeight: 800 }}>
                Masuk ke Portal REKSA STIMI
              </h1>
              <p style={{ fontSize: 13.5, lineHeight: 1.6, color: "var(--md-on-surface-variant)", margin: 0 }}>
                Gunakan username dan password akun terdaftar Anda untuk mengakses layanan sesuai peran di sistem RPL STIMI YAPMI Makassar.
              </p>
            </div>
          </div>

          <div
            style={{
              display: "grid",
              gap: 10,
              background: "var(--md-surface-2)",
              border: "1px solid var(--md-outline-variant)",
              borderRadius: 14,
              padding: "16px 18px",
            }}
          >
            <div style={{ fontSize: 12.5, fontWeight: 800, color: "var(--md-on-surface)" }}>
              Akses Layanan Berdasarkan Peran Akun
            </div>
            <div style={{ display: "grid", gap: 8, fontSize: 12.5, color: "var(--md-on-surface-variant)", lineHeight: 1.45 }}>
              <div>
                <strong style={{ color: "var(--md-on-surface)" }}>Calon Mahasiswa RPL:</strong> Unggah bukti pembayaran, lengkapi biodata, LMS klaster, evaluasi diri F03, dan SK hasil konversi.
              </div>
              <div>
                <strong style={{ color: "var(--md-on-surface)" }}>Tim Penilai / Asesor:</strong> Pemeriksaan portofolio F03 dan penilaian VATM sesuai SK penugasan periode.
              </div>
              <div>
                <strong style={{ color: "var(--md-on-surface)" }}>Admin, Akademik &amp; Keuangan:</strong> Verifikasi pembayaran, plotting penilai, pleno SK, dan pelaporan SIERRA.
              </div>
            </div>
          </div>
        </section>

        {/* Right Side: Form Card */}
        <section
          className="auth-card"
          aria-label="Form login akun"
          style={{ padding: "32px 30px", justifyContent: "space-between" }}
        >
          <div>
            <div className="auth-card-heading" style={{ marginBottom: 18, paddingBottom: 14 }}>
              <h2 style={{ fontSize: 22, margin: "0 0 4px 0" }}>Selamat Datang Kembali</h2>
              <p style={{ fontSize: 12.5, margin: 0 }}>Masukkan username dan password akun Anda.</p>
            </div>

            <LoginForm />
          </div>

          <div className="auth-switch" style={{ marginTop: 20, paddingTop: 14 }}>
            Belum memiliki akun calon mahasiswa?{" "}
            <Link href="/register">Daftar Akun RPL</Link>
          </div>
        </section>
      </div>

      {/* Footer */}
      <footer className="auth-footer">
        <p>© 2026 STIMI YAPMI Makassar · Sistem Rekognisi Pembelajaran Lampau (RPL Tipe A)</p>
      </footer>
    </main>
  );
}
