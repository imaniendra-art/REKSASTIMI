import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { dashboardByRole } from "@/lib/roles";
import { RegisterForm } from "./RegisterForm";
import { ThemeSelector } from "@/components/theme/ThemeSelector";

export const metadata: Metadata = {
  title: "Daftar Akun RPL | REKSA STIMI YAPMI Makassar",
  description:
    "Pendaftaran akun calon mahasiswa S1 Manajemen jalur RPL Tipe A STIMI YAPMI Makassar. Proses awal hanya sekitar 1 menit.",
};

const KLASTER_MAP: Record<string, string> = {
  sdm: "Manajemen SDM",
  pemasaran: "Manajemen Pemasaran",
  keuangan: "Manajemen Keuangan",
  bisnis: "Pengembangan Bisnis",
};

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ klaster?: string }>;
}) {
  const session = await getSession();

  if (session) {
    redirect(dashboardByRole[session.role]);
  }

  const params = await searchParams;
  const klasterKey = (params.klaster ?? "").toLowerCase();
  const initialConcentration = KLASTER_MAP[klasterKey] ?? "Manajemen SDM";

  return (
    <main className="auth-page auth-page-register">
      {/* Top Utility Navigation */}
      <nav className="auth-nav" aria-label="Navigasi halaman pendaftaran">
        <Link href="/" className="auth-back-link" title="Kembali ke Halaman Utama">
          <span aria-hidden="true">←</span>
          <span>Kembali ke Beranda</span>
        </Link>
        <ThemeSelector />
      </nav>

      {/* Main Auth Shell */}
      <div className="auth-shell">
        {/* Left Side: Institutional Campus Showcase & Preparation Checklist */}
        <section className="auth-showcase" aria-label="Panduan Persiapan Pendaftaran RPL">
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

              <div className="mt-5">
                <h1>Yang Perlu Disiapkan untuk Mendaftar</h1>
                <p className="auth-showcase-lead">
                  Pembuatan akun hanya sekitar 1 menit. Setelah akun aktif, Anda langsung mengunggah bukti transfer beserta 4 berkas dasar agar diverifikasi sekaligus oleh tim keuangan.
                </p>
              </div>
            </div>

            <div className="auth-showcase-panel">
              <div className="auth-showcase-panel-title">1. Berkas yang Perlu Difoto dari HP / PDF</div>
              <div className="auth-checklist-grid">
                <div className="auth-checklist-item">
                  <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#93c5fd" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                  <span>KTP Asli</span>
                </div>
                <div className="auth-checklist-item">
                  <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#93c5fd" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                  <span>Kartu Keluarga (KK)</span>
                </div>
                <div className="auth-checklist-item">
                  <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#93c5fd" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                  <span>Akta Kelahiran</span>
                </div>
                <div className="auth-checklist-item">
                  <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#93c5fd" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                  <span>Ijazah SMA/SMK/D3</span>
                </div>
              </div>

              <div className="border-t border-white/15 pt-3">
                <div className="auth-showcase-panel-title mb-2.5">2. Alur Setelah Akun Dibuat</div>
                <div className="auth-steps-mini">
                  <div className="auth-step-mini">
                    <span className="auth-step-num">1</span>
                    <span>
                      <strong>Bayar &amp; Unggah 4 Berkas:</strong> Kirim bukti transfer bersama foto KTP, KK, Akta, dan Ijazah (diverifikasi 1 kali, 1–24 jam kerja).
                    </span>
                  </div>
                  <div className="auth-step-mini">
                    <span className="auth-step-num">2</span>
                    <span>
                      <strong>Lengkapi Biodata &amp; CV Kerja:</strong> Isi identitas diri sesuai KTP dan riwayat pengalaman kerja/pendidikan.
                    </span>
                  </div>
                  <div className="auth-step-mini">
                    <span className="auth-step-num">3</span>
                    <span>
                      <strong>Pilih Mata Kuliah &amp; Evaluasi:</strong> Ajukan mata kuliah konversi, ikuti tes mandiri, lalu unggah bukti portofolio.
                    </span>
                  </div>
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

        {/* Right Side: Form Registrasi */}
        <section className="auth-card" aria-label="Form registrasi mahasiswa baru">
          <div>
            <div className="auth-card-heading">
              <h2>Buat Akun Calon Mahasiswa RPL</h2>
              <p>Pilih konsentrasi studi S1 Manajemen dan lengkapi data awal Anda.</p>
            </div>

            <RegisterForm initialConcentration={initialConcentration} />
          </div>

          <div className="auth-switch">
            Sudah memiliki akun? <Link href="/login">Masuk di sini</Link>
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
