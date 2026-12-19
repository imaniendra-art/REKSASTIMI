import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { dashboardByRole } from "@/lib/roles";
import { getSession } from "@/lib/session";
import { LoginForm } from "./LoginForm";
import { ThemeSelector } from "@/components/theme/ThemeSelector";

export const metadata: Metadata = {
  title: "Masuk Portal | REKSA STIMI YAPMI Makassar",
  description:
    "Masuk ke portal Rekognisi Pembelajaran Lampau (REKSA) STIMI YAPMI Makassar untuk calon mahasiswa RPL, asesor penilai, dan pengelola akademik.",
};

export default async function LoginPage() {
  const session = await getSession();

  if (session) {
    redirect(dashboardByRole[session.role]);
  }

  return (
    <main className="auth-page">
      {/* Top Utility Navigation */}
      <nav className="auth-nav" aria-label="Navigasi halaman masuk">
        <Link href="/" className="auth-back-link" title="Kembali ke Halaman Utama">
          <span aria-hidden="true">←</span>
          <span>Kembali ke Beranda</span>
        </Link>
        <ThemeSelector />
      </nav>

      {/* Main Auth Shell */}
      <div className="auth-shell">
        {/* Left Side: Institutional Campus Showcase */}
        <section className="auth-showcase" aria-label="Informasi Portal REKSA STIMI">
          <img
            src="/images/campus-stimi-yapmi.webp"
            alt=""
            aria-hidden="true"
            className="auth-showcase-bg"
          />
          <div className="auth-showcase-scrim" aria-hidden="true" />

          <div className="auth-showcase-content">
            <div>
              <Link href="/" className="auth-brand" aria-label="Beranda REKSA STIMI">
                <div className="auth-logo-box">
                  <img src="/logo_stimi.png" alt="Logo STIMI YAPMI Makassar" width={36} height={36} />
                </div>
                <div className="auth-logo-box">
                  <img src="/icon-logo-reksa.png" alt="Logo REKSA STIMI" width={36} height={36} />
                </div>
                <div className="auth-brand-text">
                  <div className="auth-brand-title">
                    <span>REKSA</span>
                    <span>STIMI</span>
                  </div>
                  <span className="auth-brand-sub">STIMI YAPMI MAKASSAR</span>
                </div>
              </Link>

              <div className="mt-6">
                <h1>Masuk ke Portal REKSA STIMI</h1>
                <p className="auth-showcase-lead">
                  Gunakan username dan password akun terdaftar Anda untuk mengakses layanan sesuai peran pada program RPL Tipe A STIMI YAPMI Makassar.
                </p>
              </div>
            </div>

            <div className="auth-showcase-panel">
              <div className="auth-showcase-panel-title">Akses Layanan Berdasarkan Peran Akun</div>
              <div className="auth-showcase-list">
                <div>
                  <strong>Calon Mahasiswa RPL:</strong> Unggah bukti pembayaran, lengkapi biodata, LMS klaster, evaluasi diri F03, dan SK hasil konversi.
                </div>
                <div>
                  <strong>Tim Penilai / Asesor:</strong> Pemeriksaan portofolio F03 dan penilaian VATM sesuai SK penugasan periode.
                </div>
                <div>
                  <strong>Admin, Akademik &amp; Keuangan:</strong> Verifikasi pembayaran, plotting penilai, pleno SK, dan pelaporan SIERRA.
                </div>
              </div>
            </div>

            <div className="auth-trust-strip" aria-label="Legalitas program">
              <span className="auth-trust-badge">
                <svg aria-hidden="true" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                  <path d="m9 12 2 2 4-4" />
                </svg>
                <span>BAN-PT &quot;Baik Sekali&quot;</span>
              </span>
              <span className="auth-trust-badge">Permendikbudristek 41/2021</span>
              <span className="auth-trust-badge">Terdaftar PDDikti</span>
            </div>
          </div>
        </section>

        {/* Right Side: Form Card */}
        <section className="auth-card" aria-label="Form login akun">
          <div>
            <div className="auth-card-heading">
              <h2>Selamat Datang Kembali</h2>
              <p>Masukkan username dan password akun Anda untuk melanjutkan.</p>
            </div>

            <LoginForm />
          </div>

          <div className="auth-switch">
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
