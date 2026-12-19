import type { Metadata } from "next";
import Link from "next/link";
import { ThemeSelector } from "@/components/theme/ThemeSelector";
import { VerifyLookupForm } from "./VerifyLookupForm";

export const metadata: Metadata = {
  title: "Verifikasi Dokumen QR | REKSA STIMI YAPMI Makassar",
  description:
    "Cek keaslian SK Hasil RPL, Transkrip Konversi, dan Sertifikat Kompetensi yang diterbitkan STIMI YAPMI Makassar menggunakan token QR Code.",
};

export default function VerifyDokumenIndexPage() {
  return (
    <main
      className="flex min-h-screen flex-col justify-between px-4 py-6 sm:px-5"
      style={{ backgroundColor: "var(--md-surface)", color: "var(--md-on-surface)" }}
    >
      <nav className="mx-auto flex w-full max-w-[720px] items-center justify-between gap-3">
        <Link href="/" className="auth-back-link">
          <span aria-hidden="true">←</span>
          <span>Kembali ke Beranda</span>
        </Link>
        <ThemeSelector />
      </nav>

      <section className="mx-auto my-auto w-full max-w-[560px] py-10">
        <div
          className="overflow-hidden border p-6 sm:p-8"
          style={{
            backgroundColor: "var(--md-surface-1)",
            borderColor: "var(--md-outline-variant)",
            borderRadius: "var(--md-radius-card)",
            boxShadow: "var(--md-shadow-2)",
          }}
        >
          <div className="mb-6 flex items-center gap-3">
            <div
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-white p-1"
              style={{ border: "1px solid var(--md-outline-variant)" }}
            >
              <img
                src="/logo_stimi.png"
                alt="Logo STIMI YAPMI Makassar"
                width={36}
                height={36}
                className="h-full w-full object-contain"
              />
            </div>
            <div
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-white p-1"
              style={{ border: "1px solid var(--md-outline-variant)" }}
            >
              <img
                src="/icon-logo-reksa.png"
                alt="Logo REKSA STIMI"
                width={36}
                height={36}
                className="h-full w-full object-contain"
              />
            </div>
            <div>
              <h1 className="text-[19px] font-extrabold leading-tight sm:text-[21px]">
                Verifikasi Keaslian Dokumen
              </h1>
              <p className="text-[12.5px]" style={{ color: "var(--md-on-surface-variant)" }}>
                REKSA · STIMI YAPMI Makassar
              </p>
            </div>
          </div>

          <p className="mb-5 text-[14px] leading-relaxed" style={{ color: "var(--md-on-surface-variant)" }}>
            Masukkan kode token yang tertera di bawah QR Code pada SK Hasil RPL, Transkrip Konversi,
            atau Sertifikat Kompetensi, atau tempel tautan verifikasi lengkapnya.
          </p>

          <VerifyLookupForm />

          <div
            className="mt-6 border-t pt-4 text-[12.5px] leading-relaxed"
            style={{
              borderColor: "var(--md-outline-variant)",
              color: "var(--md-on-surface-variant)",
            }}
          >
            <strong style={{ color: "var(--md-on-surface)" }}>Tips:</strong> Anda juga dapat langsung
            memindai QR Code pada dokumen cetak menggunakan kamera ponsel untuk membuka halaman
            verifikasi secara otomatis.
          </div>
        </div>
      </section>

      <footer className="mx-auto w-full max-w-[720px] text-center text-[11.5px] font-semibold" style={{ color: "var(--md-on-surface-variant)" }}>
        © 2026 STIMI YAPMI Makassar · Sistem Rekognisi Pembelajaran Lampau (RPL Tipe A)
      </footer>
    </main>
  );
}
