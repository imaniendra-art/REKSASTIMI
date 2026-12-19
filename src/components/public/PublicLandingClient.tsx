"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ThemeSelector } from "@/components/theme/ThemeSelector";

const NAV_ITEMS = [
  { href: "#profil-pekerja", label: "Peserta RPL" },
  { href: "#kampus-rpl", label: "Jalur Pengakuan" },
  { href: "#alur", label: "Alur Proses" },
  { href: "#katalog-klaster", label: "Klaster Mata Kuliah" },
  { href: "#legalitas-faq", label: "Legalitas & FAQ" },
];

type LegalDocKey = "rpl" | "prodi" | "pts";

const LEGAL_DOCS: Record<
  LegalDocKey,
  {
    title: string;
    label: string;
    issuer: string;
    summary: string;
    verifyLabel: string;
    verifyUrl: string;
  }
> = {
  rpl: {
    title: "Sertifikat & Izin Penyelenggaraan RPL Tipe A",
    label: "Sertifikat RPL",
    issuer: "Kemendikbudristek / Sistem SIERRA RPL",
    summary:
      "STIMI YAPMI Makassar menyelenggarakan program Rekognisi Pembelajaran Lampau (RPL) Tipe A untuk Program Studi S1 Manajemen berdasarkan Permendikbudristek No. 41 Tahun 2021 dan terdaftar di portal resmi SIERRA.",
    verifyLabel: "Buka Portal SIERRA RPL",
    verifyUrl: "https://sierra.kemdiktisaintek.go.id/",
  },
  prodi: {
    title: "SK Akreditasi Program Studi S1 Manajemen",
    label: "SK Akreditasi Prodi",
    issuer: "BAN-PT / LAMEMBA",
    summary:
      "Program Studi S1 Manajemen STIMI YAPMI Makassar menyandang peringkat akreditasi resmi BAN-PT \"Baik Sekali\", menjamin kesetaraan kualitas kurikulum serta keabsahan ijazah Sarjana Manajemen (S.M.) jalur RPL.",
    verifyLabel: "Cek di Direktori BAN-PT",
    verifyUrl: "https://www.banpt.or.id/direktori/prodi/pencarian_prodi.php",
  },
  pts: {
    title: "SK Akreditasi Institusi Perguruan Tinggi (PTS)",
    label: "SK Akreditasi PTS",
    issuer: "Badan Akreditasi Nasional Perguruan Tinggi (BAN-PT)",
    summary:
      "Sekolah Tinggi Ilmu Manajemen Indonesia (STIMI) YAPMI Makassar (SK Pendirian Mendikbud No. 220 Tahun 1986) berstatus perguruan tinggi terakreditasi resmi BAN-PT dengan peringkat \"Baik Sekali\".",
    verifyLabel: "Cek Direktori Institusi BAN-PT",
    verifyUrl: "https://www.banpt.or.id/direktori/institusi/pencarian_institusi.php",
  },
};

const WORKER_PROFILES = [
  {
    title: "Manajer Operasional & Supervisor",
    subtitle: "Kepala Cabang, Koordinator Produksi, Team Leader",
    image: "/images/worker-operations.webp",
    alt: "Manajer operasional memeriksa alur kerja dengan tablet di kantor",
    description:
      "Pengalaman memimpin tim, menyusun SOP operasional, kontrol mutu, dan pengelolaan logistik dapat dikonversi menjadi SKS Manajemen Operasional dan Kepemimpinan.",
    evidence: "SK Jabatan / Penugasan, SOP Unit Kerja, Laporan Kinerja",
  },
  {
    title: "Staf & Praktisi HRD / Keuangan",
    subtitle: "HRD, Payroll, Akuntansi, Analis Anggaran, Perbankan",
    image: "/images/worker-hr-finance.webp",
    alt: "Profesional HRD dan keuangan meninjau laporan di meja kerja",
    description:
      "Pengalaman rekrutmen, evaluasi kinerja karyawan, penyusunan laporan keuangan, anggaran, atau perpajakan diakui pada klaster Manajemen SDM dan Keuangan.",
    evidence: "Portofolio Rekrutmen, Laporan Keuangan, Brevet / Sertifikat BNSP",
  },
  {
    title: "Wirausahawan & Pemilik UMKM",
    subtitle: "Pemilik Usaha, Pengelola Toko, Bisnis Digital",
    image: "/images/worker-entrepreneur.webp",
    alt: "Pemilik usaha meninjau data pertumbuhan bisnis pada laptop",
    description:
      "Pengalaman membangun dan menjalankan usaha, mulai dari perencanaan bisnis, pemasaran digital, hingga pengelolaan penjualan, dapat diajukan sebagai SKS terapan.",
    evidence: "NIB / Legalitas Usaha, Business Plan, Laporan Penjualan",
  },
  {
    title: "ASN, TNI / POLRI & Lulusan Diploma",
    subtitle: "PNS, Personel TNI/POLRI, Pegawai BUMN, Lulusan D1-D3",
    image: "/images/worker-asn-diploma.webp",
    alt: "ASN dan lulusan diploma meninjau berkas transkrip dan portofolio kerja di ruang rapat",
    description:
      "Rekam jejak dinas, diklat teknis maupun kepemimpinan, serta transkrip kuliah D1/D2/D3 dapat diakui atau ditransfer melalui asesmen dan LMS fleksibel.",
    evidence: "SK Pangkat / Tugas, Sertifikat Diklat, Transkrip Terdahulu",
  },
];

const KLASTER_DATA = [
  {
    id: "sdm",
    name: "Manajemen SDM",
    code: "Klaster A",
    desc: "Mencakup pengelolaan tenaga kerja, rekrutmen, kompensasi, evaluasi kinerja, kepemimpinan, dan perilaku organisasi.",
    courses: [
      { kode: "MSDM101", nama: "Manajemen Sumber Daya Manusia", sks: 3, semester: 3, evidence: "Surat tugas/jabatan HRD, SOP kepegawaian, bukti rekrutmen atau evaluasi karyawan" },
      { kode: "MSDM102", nama: "Perilaku Organisasi", sks: 3, semester: 4, evidence: "Surat rekomendasi atasan, bukti kepemimpinan tim, sertifikat pelatihan leadership" },
      { kode: "MSDM201", nama: "Pengembangan Karir & Pelatihan", sks: 3, semester: 5, evidence: "Sertifikat trainer, modul pelatihan internal kantor, sertifikat BNSP MSDM" },
      { kode: "MSDM202", nama: "Hubungan Industrial", sks: 3, semester: 6, evidence: "Dokumen peraturan perusahaan/PKB, catatan mediasi kerja, SK tim kerja" },
    ],
  },
  {
    id: "pemasaran",
    name: "Manajemen Pemasaran",
    code: "Klaster B",
    desc: "Mencakup strategi promosi, riset pasar, perilaku konsumen, negosiasi penjualan, dan pemasaran digital.",
    courses: [
      { kode: "MKT101", nama: "Manajemen Pemasaran", sks: 3, semester: 3, evidence: "Rencana program pemasaran, portofolio kampanye produk, laporan target penjualan" },
      { kode: "MKT102", nama: "Riset Pemasaran", sks: 3, semester: 4, evidence: "Laporan analisis kompetitor, survei kepuasan pelanggan, data riset pasar" },
      { kode: "MKT201", nama: "Pemasaran Digital & E-Commerce", sks: 3, semester: 5, evidence: "Laporan kampanye iklan digital, portofolio akun bisnis, sertifikat pemasaran digital" },
      { kode: "MKT202", nama: "Manajemen Penjualan & Distribusi", sks: 3, semester: 6, evidence: "Surat penugasan supervisor sales, catatan distribusi barang, sertifikat negosiasi" },
    ],
  },
  {
    id: "keuangan",
    name: "Manajemen Keuangan",
    code: "Klaster C",
    desc: "Mencakup analisis laporan keuangan, anggaran operasional, perpajakan, investasi, dan perbankan bisnis.",
    courses: [
      { kode: "KEU101", nama: "Manajemen Keuangan Dasar", sks: 3, semester: 3, evidence: "Buku kas operasional, dokumen penyusunan anggaran, surat tugas staf keuangan" },
      { kode: "KEU102", nama: "Analisis Laporan Keuangan", sks: 3, semester: 4, evidence: "Laporan neraca dan laba rugi tahunan, sertifikat akuntansi atau brevet" },
      { kode: "KEU201", nama: "Perpajakan Bisnis", sks: 3, semester: 5, evidence: "Bukti pelaporan SPT tahunan badan atau pribadi, sertifikat Brevet Pajak A/B" },
      { kode: "KEU202", nama: "Manajemen Investasi & Pasar Modal", sks: 3, semester: 6, evidence: "Analisis kelayakan usaha/investasi, portofolio instrumen keuangan, sertifikat WPPE/WMI" },
    ],
  },
  {
    id: "bisnis",
    name: "Kewirausahaan & Operasional",
    code: "Klaster D · Pengembangan Bisnis",
    desc: "Mencakup pendirian usaha, perizinan, perencanaan model bisnis, pengembangan bisnis, manajemen operasional, dan tata kelola UMKM.",
    courses: [
      { kode: "WIR101", nama: "Kewirausahaan Mandiri", sks: 3, semester: 2, evidence: "NIB (Nomor Induk Berusaha), legalitas usaha CV/PT, profil usaha berjalan" },
      { kode: "WIR102", nama: "Perencanaan Bisnis", sks: 3, semester: 4, evidence: "Dokumen Business Model Canvas, proposal kemitraan, rencana pengembangan usaha" },
      { kode: "MAN101", nama: "Pengantar Manajemen & Bisnis", sks: 3, semester: 1, evidence: "Surat keterangan masa kerja minimal 2 tahun, SK pengangkatan jabatan" },
      { kode: "MAN201", nama: "Manajemen Operasional", sks: 3, semester: 5, evidence: "SOP alur produksi/layanan, sertifikat manajemen mutu, laporan efisiensi kerja" },
    ],
  },
];

const FAQS = [
  {
    q: "Apakah ijazah lulusan jalur RPL berbeda dengan jalur kuliah reguler?",
    a: "Tidak berbeda. Lulusan jalur RPL menerima ijazah Sarjana Manajemen (S.M.) dan transkrip akademik yang sama dengan mahasiswa reguler STIMI YAPMI Makassar, serta dilaporkan resmi di PDDikti.",
  },
  {
    q: "Berapa maksimal SKS yang dapat dikonversikan?",
    a: "Berdasarkan Permendikbudristek No. 41 Tahun 2021, pengakuan pengalaman kerja atau transfer kredit dapat mencapai maksimal 100 SKS dari total 144 SKS program sarjana. Sisa mata kuliah diselesaikan secara terarah.",
  },
  {
    q: "Bagaimana jika sertifikat pelatihan atau bukti kerja lama sudah hilang?",
    a: "Di REKSA STIMI tersedia modul pembelajaran mandiri per klaster lengkap dengan video materi dan kuis evaluasi. Peserta yang lulus kuis akan memperoleh Sertifikat Kompetensi STIMI yang sah digunakan dalam pengajuan konversi SKS.",
  },
  {
    q: "Berapa lama proses penilaian hingga SK Konversi terbit?",
    a: "Setelah dokumen evaluasi diri F03 diajukan lengkap, rata-rata penilaian oleh tim asesor berlangsung 3 sampai 7 hari kerja hingga dibahas dalam rapat pleno.",
  },
  {
    q: "Apakah mahasiswa bisa mengajukan sanggahan bila hasil konversi dirasa kurang sesuai?",
    a: "Ya. Sebelum Berita Acara Pleno dan SK Final ditetapkan, mahasiswa memiliki hak untuk mengajukan sanggahan disertai bukti pendukung tambahan langsung melalui portal.",
  },
];

export function PublicLandingClient() {
  const [activeKlaster, setActiveKlaster] = useState("sdm");
  const [activeFaq, setActiveFaq] = useState<number | null>(0);
  const [activeLegalDoc, setActiveLegalDoc] = useState<LegalDocKey | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const modalRef = useRef<HTMLDivElement | null>(null);
  const modalCloseRef = useRef<HTMLButtonElement | null>(null);
  const lastFocusedRef = useRef<HTMLElement | null>(null);

  const selectedKlaster = KLASTER_DATA.find((k) => k.id === activeKlaster) || KLASTER_DATA[0];
  const selectedLegalDoc = activeLegalDoc ? LEGAL_DOCS[activeLegalDoc] : null;

  const openLegalDoc = (key: LegalDocKey) => {
    lastFocusedRef.current = document.activeElement as HTMLElement | null;
    setActiveLegalDoc(key);
  };

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileMenuOpen(false);
    };
    window.addEventListener("keydown", handleEsc);
    return () => window.removeEventListener("keydown", handleEsc);
  }, [mobileMenuOpen]);

  useEffect(() => {
    if (!activeLegalDoc) return;

    modalCloseRef.current?.focus();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setActiveLegalDoc(null);
        return;
      }
      if (e.key !== "Tab" || !modalRef.current) return;

      const focusable = Array.from(
        modalRef.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'
        )
      );
      if (focusable.length === 0) return;

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      lastFocusedRef.current?.focus();
    };
  }, [activeLegalDoc]);

  return (
    <div
      style={{
        minHeight: "100vh",
        backgroundColor: "var(--md-surface)",
        color: "var(--md-on-surface)",
        transition: "background-color 0.2s ease, color 0.2s ease",
      }}
    >
      {/* Top Institutional Bar (Desktop) */}
      <div
        className="hidden border-b text-[12px] md:block"
        style={{
          backgroundColor: "#062b66",
          borderColor: "rgba(255,255,255,0.12)",
          color: "#dbeafe",
        }}
      >
        <div className="mx-auto flex max-w-[1280px] items-center justify-between px-5 py-2">
          <div className="flex items-center gap-4">
            <span>Sekolah Tinggi Ilmu Manajemen Indonesia (STIMI) YAPMI Makassar</span>
            <span aria-hidden="true" className="opacity-40">|</span>
            <span>Jl. Perintis Kemerdekaan KM. 9, Tamalanrea</span>
          </div>
          <div className="flex items-center gap-4 font-semibold">
            <span>Akreditasi BAN-PT Baik Sekali</span>
            <span aria-hidden="true" className="opacity-40">|</span>
            <Link href="/verify/dokumen" className="text-white hover:underline">
              Verifikasi Keaslian SK
            </Link>
          </div>
        </div>
      </div>

      {/* Main Header */}
      <header
        style={{
          position: "sticky",
          top: 0,
          zIndex: 50,
          backgroundColor: "var(--header-bg)",
          backdropFilter: "blur(12px)",
          WebkitBackdropFilter: "blur(12px)",
          borderBottom: "1px solid var(--md-outline-variant)",
        }}
      >
        <div className="mx-auto flex h-[68px] max-w-[1280px] items-center justify-between gap-2 px-3.5 sm:h-[74px] sm:gap-4 sm:px-5">
          <Link href="/" className="flex min-w-0 items-center gap-2 no-underline sm:gap-3">
            <div
              className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-[10px] bg-white p-1 sm:h-11 sm:w-11"
              style={{ border: "1px solid var(--md-outline-variant)" }}
            >
              <img src="/logo_stimi.png" alt="Logo STIMI YAPMI Makassar" width={40} height={40} className="h-full w-full object-contain" />
            </div>
            <div
              className="hidden h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-[10px] bg-white p-1 sm:flex sm:h-11 sm:w-11"
              style={{ border: "1px solid var(--md-outline-variant)" }}
            >
              <img src="/icon-logo-reksa.png" alt="Logo REKSA STIMI" width={40} height={40} className="h-full w-full object-contain" />
            </div>
            <div className="min-w-0 leading-tight">
              <div className="flex items-baseline gap-1 text-[14.5px] font-extrabold tracking-tight whitespace-nowrap sm:gap-1.5 sm:text-[19px]">
                <span style={{ color: "var(--md-primary)" }}>REKSA</span>
                <span style={{ color: "var(--md-on-surface)" }}>STIMI</span>
              </div>
              <div className="truncate text-[9.5px] font-semibold sm:text-[11px]" style={{ color: "var(--md-on-surface-variant)" }}>
                RPL S1 Manajemen
              </div>
            </div>
          </Link>

          <nav aria-label="Navigasi utama" className="hidden items-center gap-6 lg:flex">
            {NAV_ITEMS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="py-2 text-[13.5px] font-semibold transition-colors hover:underline"
                style={{ color: "var(--md-on-surface-variant)" }}
              >
                {item.label}
              </a>
            ))}
          </nav>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
            <ThemeSelector />

            <Link
              href="/login"
              className="hidden min-h-[40px] items-center rounded-[10px] px-4 text-[13px] font-bold whitespace-nowrap transition-colors sm:inline-flex"
              style={{
                border: "1.5px solid var(--md-primary)",
                color: "var(--md-primary)",
                backgroundColor: "transparent",
              }}
            >
              Masuk
            </Link>

            <Link
              href="/register"
              className="inline-flex min-h-[40px] items-center rounded-[10px] px-3.5 text-[12.5px] font-bold whitespace-nowrap transition-opacity hover:opacity-90 sm:px-4 sm:text-[13px]"
              style={{
                backgroundColor: "var(--md-primary)",
                color: "var(--md-on-primary)",
              }}
            >
              Daftar RPL
            </Link>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-nav-menu"
              aria-label={mobileMenuOpen ? "Tutup menu navigasi" : "Buka menu navigasi"}
              className="inline-flex h-[40px] w-[40px] items-center justify-center rounded-[10px] lg:hidden"
              style={{
                backgroundColor: "var(--md-surface-1)",
                color: "var(--md-on-surface)",
                border: "1px solid var(--md-outline-variant)",
              }}
            >
              {mobileMenuOpen ? (
                <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              ) : (
                <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="4" y1="7" x2="20" y2="7" />
                  <line x1="4" y1="12" x2="20" y2="12" />
                  <line x1="4" y1="17" x2="20" y2="17" />
                </svg>
              )}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <nav
            id="mobile-nav-menu"
            aria-label="Navigasi seluler"
            className="border-t px-4 py-3 lg:hidden"
            style={{
              backgroundColor: "var(--md-surface-1)",
              borderColor: "var(--md-outline-variant)",
              boxShadow: "var(--md-shadow-2)",
            }}
          >
            <div className="mx-auto flex max-w-[1280px] flex-col gap-1">
              {NAV_ITEMS.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex min-h-[42px] items-center rounded-[10px] px-3 text-[14px] font-semibold transition-colors"
                  style={{ color: "var(--md-on-surface)" }}
                >
                  {item.label}
                </a>
              ))}
              <Link
                href="/verify/dokumen"
                onClick={() => setMobileMenuOpen(false)}
                className="flex min-h-[42px] items-center rounded-[10px] px-3 text-[14px] font-semibold"
                style={{ color: "var(--md-primary)" }}
              >
                Verifikasi Keaslian SK
              </Link>
              <div
                className="mt-2 flex gap-2 border-t pt-3 sm:hidden"
                style={{ borderColor: "var(--md-outline-variant)" }}
              >
                <Link
                  href="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="inline-flex min-h-[42px] flex-1 items-center justify-center rounded-[10px] text-[13.5px] font-bold"
                  style={{
                    border: "1.5px solid var(--md-primary)",
                    color: "var(--md-primary)",
                  }}
                >
                  Masuk Portal
                </Link>
                <Link
                  href="/register"
                  onClick={() => setMobileMenuOpen(false)}
                  className="inline-flex min-h-[42px] flex-1 items-center justify-center rounded-[10px] text-[13.5px] font-bold"
                  style={{
                    backgroundColor: "var(--md-primary)",
                    color: "var(--md-on-primary)",
                  }}
                >
                  Daftar RPL
                </Link>
              </div>
            </div>
          </nav>
        )}
      </header>

      <main>
        {/* Hero Section */}
        <section className="mx-auto max-w-[1280px] px-4 pt-9 pb-12 sm:px-5 lg:pt-12 lg:pb-14">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-stretch lg:gap-10">
            <div className="flex flex-col justify-between lg:col-span-6">
              <div>
                <h1
                  className="mb-4 font-extrabold tracking-tight"
                  style={{
                    fontSize: "clamp(30px, 3.8vw, 46px)",
                    lineHeight: 1.14,
                    color: "var(--md-on-surface)",
                  }}
                >
                  Konversi Pengalaman Kerja Menjadi Gelar{" "}
                  <span style={{ color: "var(--md-primary)" }}>Sarjana Manajemen (S1)</span>
                </h1>

                <p
                  className="mb-6 text-[15.5px] leading-relaxed sm:text-[16px]"
                  style={{ color: "var(--md-on-surface-variant)" }}
                >
                  Program resmi <strong>S1 Manajemen Jalur RPL Tipe A</strong> di{" "}
                  <strong>STIMI YAPMI Makassar</strong> melalui sistem <strong>REKSA STIMI</strong>. Pengalaman kerja di
                  bidang operasional, SDM, pemasaran, keuangan, wirausaha UMKM, hingga pengabdian ASN dan TNI/POLRI dapat
                  dinilai menjadi <strong style={{ color: "var(--md-on-surface)" }}>hingga 100 SKS sah</strong> yang
                  terdaftar di PDDikti.
                </p>

                <div className="mb-7 flex flex-col gap-3">
                  <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
                    <Link
                      href="/register"
                      className="inline-flex min-h-[46px] items-center justify-center rounded-[10px] px-6 py-2.5 text-center text-[14px] font-bold transition-opacity hover:opacity-90 sm:min-w-[190px]"
                      style={{
                        backgroundColor: "var(--md-primary)",
                        color: "var(--md-on-primary)",
                      }}
                    >
                      Daftar Akun RPL
                    </Link>

                    <a
                      href="https://wa.me/628998701617?text=Halo%20Panitia%20RPL%20STIMI%20YAPMI,%20saya%20ingin%20konsultasi%20jalur%20RPL"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-[10px] px-5 py-2.5 text-center text-[14px] font-bold transition-colors"
                      style={{
                        backgroundColor: "var(--md-surface-1)",
                        color: "var(--md-on-surface)",
                        border: "1px solid var(--md-outline)",
                      }}
                    >
                      <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ color: "var(--md-primary)" }}>
                        <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
                      </svg>
                      <span>Konsultasi Tim PMB</span>
                    </a>
                  </div>

                  <div>
                    <a
                      href="#katalog-klaster"
                      className="inline-flex items-center gap-1.5 text-[13.5px] font-bold hover:underline"
                      style={{ color: "var(--md-primary)" }}
                    >
                      <span>Telusuri Klaster Mata Kuliah &amp; Contoh Bukti</span>
                      <span aria-hidden="true">↓</span>
                    </a>
                  </div>
                </div>
              </div>

              <div
                className="grid grid-cols-3 gap-3 rounded-xl p-4 sm:gap-5"
                style={{
                  backgroundColor: "var(--md-surface-1)",
                  border: "1px solid var(--md-outline-variant)",
                }}
              >
                <div>
                  <div className="text-[20px] font-extrabold tabular-nums sm:text-[23px]" style={{ color: "var(--md-primary)" }}>
                    100 SKS
                  </div>
                  <div className="text-[12px] font-medium" style={{ color: "var(--md-on-surface-variant)" }}>
                    Batas Maksimal Konversi
                  </div>
                </div>
                <div style={{ borderLeft: "1px solid var(--md-outline-variant)", paddingLeft: 14 }}>
                  <div className="text-[20px] font-extrabold tabular-nums sm:text-[23px]" style={{ color: "var(--md-primary)" }}>
                    1-2 Thn
                  </div>
                  <div className="text-[12px] font-medium" style={{ color: "var(--md-on-surface-variant)" }}>
                    Estimasi Penyelesaian S1
                  </div>
                </div>
                <div style={{ borderLeft: "1px solid var(--md-outline-variant)", paddingLeft: 14 }}>
                  <div className="text-[20px] font-extrabold sm:text-[23px]" style={{ color: "var(--md-primary)" }}>
                    Baik Sekali
                  </div>
                  <div className="text-[12px] font-medium" style={{ color: "var(--md-on-surface-variant)" }}>
                    Akreditasi BAN-PT S1
                  </div>
                </div>
              </div>
            </div>

            {/* Clean Unobstructed Management Photo + Campus Dock */}
            <div className="flex flex-col lg:col-span-6">
              <div
                className="flex h-full flex-col overflow-hidden rounded-xl"
                style={{
                  border: "1px solid var(--md-outline)",
                  backgroundColor: "var(--md-surface-1)",
                  boxShadow: "var(--md-shadow-2)",
                }}
              >
                <div className="aspect-[16/10] w-full flex-1 overflow-hidden lg:aspect-auto lg:min-h-[260px]">
                  <img
                    src="/images/hero-management-team.webp"
                    alt="Tim manajemen perusahaan berdiskusi strategi kerja di kantor"
                    width={1280}
                    height={800}
                    fetchPriority="high"
                    className="h-full w-full object-cover object-center"
                  />
                </div>
                <div
                  className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center"
                  style={{ borderTop: "1px solid var(--md-outline-variant)" }}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div
                      className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[10px] bg-white p-1.5"
                      style={{ border: "1px solid var(--md-outline-variant)" }}
                    >
                      <img
                        src="/logo_stimi.png"
                        alt="Lambang STIMI YAPMI Makassar"
                        width={40}
                        height={40}
                        className="h-full w-full object-contain"
                      />
                    </div>
                    <div className="min-w-0">
                      <div className="truncate text-[13.5px] font-extrabold" style={{ color: "var(--md-on-surface)" }}>
                        STIMI YAPMI Makassar
                      </div>
                      <div className="text-[12px]" style={{ color: "var(--md-on-surface-variant)" }}>
                        Kuliah S1 Manajemen (SDM, Pemasaran, Keuangan, Operasional) tanpa meninggalkan pekerjaan
                      </div>
                    </div>
                  </div>
                  <a
                    href="#kampus-rpl"
                    className="inline-flex min-h-[40px] shrink-0 items-center justify-center rounded-[10px] px-3.5 py-1.5 text-[12.5px] font-bold"
                    style={{
                      backgroundColor: "var(--md-primary-container)",
                      color: "var(--md-on-primary-container)",
                    }}
                  >
                    Info Kampus
                  </a>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Institutional Navy Band */}
        <section
          aria-label="Akreditasi dan Legalitas Institusi"
          style={{
            backgroundColor: "#062b66",
            color: "#ffffff",
          }}
        >
          <div className="mx-auto grid max-w-[1280px] grid-cols-1 gap-6 px-4 py-8 sm:grid-cols-2 sm:px-5 lg:grid-cols-4">
            {[
              {
                title: "Akreditasi BAN-PT \"Baik Sekali\"",
                sub: "Institusi dan Program Studi S1 Manajemen",
              },
              {
                title: "Berdiri Sejak 1968",
                sub: "Resmi STIMI YAPMI via SK Mendikbud No. 220/1986",
              },
              {
                title: "Permendikbudristek No. 41/2021",
                sub: "Dasar hukum resmi penyelenggaraan RPL Tipe A",
              },
              {
                title: "Terdaftar PDDikti & SIERRA",
                sub: "Ijazah S.M. sah dan setara dengan kelas reguler",
              },
            ].map((item, idx) => (
              <div
                key={idx}
                className="pl-4"
                style={{ borderLeft: "2px solid rgba(96, 165, 250, 0.55)" }}
              >
                <div className="text-[14.5px] font-extrabold text-white">{item.title}</div>
                <div className="mt-1 text-[12.5px] text-blue-100/90">{item.sub}</div>
              </div>
            ))}
          </div>
        </section>

        {/* Worker Profiles Section */}
        <section id="profil-pekerja" className="mx-auto max-w-[1280px] px-4 py-14 sm:px-5 lg:py-18">
          <div className="mb-8 flex flex-col justify-between gap-3 md:flex-row md:items-end">
            <div className="max-w-[660px]">
              <h2 className="text-[26px] font-extrabold tracking-tight sm:text-[32px]" style={{ lineHeight: 1.2 }}>
                Siapa yang Dapat Mengikuti Program RPL Manajemen?
              </h2>
            </div>
            <p className="max-w-[440px] text-[14.5px] leading-relaxed" style={{ color: "var(--md-on-surface-variant)" }}>
              Pengalaman memimpin tim, mengelola usaha, administrasi instansi, dan operasional kantor dapat dinilai oleh asesor menjadi kredit akademik resmi.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {WORKER_PROFILES.map((profile, idx) => (
              <article
                key={idx}
                className="flex flex-col overflow-hidden rounded-xl"
                style={{
                  backgroundColor: "var(--md-surface-1)",
                  border: "1px solid var(--md-outline-variant)",
                  boxShadow: "var(--md-shadow-1)",
                }}
              >
                <div className="aspect-[4/3] w-full overflow-hidden">
                  <img
                    src={profile.image}
                    alt={profile.alt}
                    width={800}
                    height={600}
                    loading="lazy"
                    className="h-full w-full object-cover object-top"
                  />
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <div className="mb-1 text-[12px] font-semibold" style={{ color: "var(--md-primary)" }}>
                    {profile.subtitle}
                  </div>
                  <h3 className="mb-2 text-[17px] font-extrabold leading-snug" style={{ color: "var(--md-on-surface)" }}>
                    {profile.title}
                  </h3>
                  <p className="mb-4 text-[13.5px] leading-relaxed" style={{ color: "var(--md-on-surface-variant)" }}>
                    {profile.description}
                  </p>
                  <div
                    className="mt-auto pt-3 text-[12px]"
                    style={{ borderTop: "1px solid var(--md-outline-variant)" }}
                  >
                    <span className="font-bold" style={{ color: "var(--md-on-surface)" }}>
                      Bukti umum:{" "}
                    </span>
                    <span style={{ color: "var(--md-on-surface-variant)" }}>{profile.evidence}</span>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* Campus Spotlight & 2 Pathways */}
        <section
          id="kampus-rpl"
          className="py-14 lg:py-18"
          style={{
            backgroundColor: "var(--md-surface-2)",
            borderTop: "1px solid var(--md-outline-variant)",
            borderBottom: "1px solid var(--md-outline-variant)",
          }}
        >
          <div className="mx-auto max-w-[1280px] px-4 sm:px-5">
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-stretch lg:gap-10">
              <div className="flex flex-col lg:col-span-5">
                <div
                  className="flex h-full flex-col overflow-hidden rounded-xl"
                  style={{
                    backgroundColor: "var(--md-surface-1)",
                    border: "1px solid var(--md-outline-variant)",
                  }}
                >
                  <div className="aspect-[16/10] w-full overflow-hidden">
                    <img
                      src="/images/campus-stimi-yapmi.webp"
                      alt="Kampus STIMI YAPMI Makassar dan mahasiswa berjas almamater biru"
                      width={1280}
                      height={720}
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="flex flex-1 flex-col justify-between p-5">
                    <div>
                      <h3 className="mb-2 text-[18.5px] font-extrabold" style={{ color: "var(--md-on-surface)" }}>
                        Kampus STIMI YAPMI Makassar
                      </h3>
                      <p className="mb-4 text-[13.5px] leading-relaxed" style={{ color: "var(--md-on-surface-variant)" }}>
                        Berlokasi di <strong>Jl. Perintis Kemerdekaan KM. 9, Tamalanrea, Kota Makassar</strong>. Berakar dari APP (1968), STIMI YAPMI menyelenggarakan pendidikan tinggi manajemen dengan dukungan ruang kuliah ber-AC, perpustakaan digital, portal akademik SIAM, dan LMS REKSA.
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {["Program S1 Manajemen (S.M.)", "Terdaftar PDDikti", "Asesor Resmi Ber-SK"].map((tag) => (
                        <span
                          key={tag}
                          className="rounded-md px-2.5 py-1 text-[11.5px] font-semibold"
                          style={{
                            backgroundColor: "var(--md-surface-2)",
                            color: "var(--md-on-surface)",
                            border: "1px solid var(--md-outline-variant)",
                          }}
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex flex-col justify-between gap-5 lg:col-span-7">
                <div>
                  <h2 className="mb-3 text-[26px] font-extrabold tracking-tight sm:text-[32px]" style={{ lineHeight: 1.2 }}>
                    Dua Jalur Pengakuan SKS di REKSA STIMI
                  </h2>
                  <p className="mb-5 text-[14.5px] leading-relaxed" style={{ color: "var(--md-on-surface-variant)" }}>
                    REKSA (Rekognisi Evaluasi dan Konversi Akademik) memfasilitasi penyetaraan capaian pembelajaran masa lampau sesuai latar belakang calon mahasiswa:
                  </p>

                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <div
                      className="rounded-xl p-5"
                      style={{
                        backgroundColor: "var(--md-surface-1)",
                        border: "1px solid var(--md-outline-variant)",
                      }}
                    >
                      <h3 className="mb-2 text-[16.5px] font-extrabold" style={{ color: "var(--md-on-surface)" }}>
                        1. Jalur Perolehan SKS (Pengalaman Kerja)
                      </h3>
                      <p className="mb-3 text-[13.5px] leading-relaxed" style={{ color: "var(--md-on-surface-variant)" }}>
                        Ditujukan bagi pekerja profesional, manajer, wirausahawan, ASN, POLRI, dan TNI dengan pengalaman kerja minimal 2-3 tahun.
                      </p>
                      <ul className="space-y-1.5 pl-4 text-[13px]" style={{ color: "var(--md-on-surface)", listStyleType: "disc" }}>
                        <li>SK jabatan, surat keterangan kerja, dan portofolio proyek</li>
                        <li>Sertifikat profesi, diklat, atau pelatihan teknis</li>
                        <li>Legalitas usaha (NIB/CV/PT) bagi wirausahawan</li>
                      </ul>
                    </div>

                    <div
                      className="rounded-xl p-5"
                      style={{
                        backgroundColor: "var(--md-surface-1)",
                        border: "1px solid var(--md-outline-variant)",
                      }}
                    >
                      <h3 className="mb-2 text-[16.5px] font-extrabold" style={{ color: "var(--md-on-surface)" }}>
                        2. Jalur Transfer SKS (Kuliah Terdahulu)
                      </h3>
                      <p className="mb-3 text-[13.5px] leading-relaxed" style={{ color: "var(--md-on-surface-variant)" }}>
                        Ditujukan bagi lulusan D1, D2, D3, atau mahasiswa pindahan dari perguruan tinggi lain yang ingin melanjutkan ke S1 Manajemen.
                      </p>
                      <ul className="space-y-1.5 pl-4 text-[13px]" style={{ color: "var(--md-on-surface)", listStyleType: "disc" }}>
                        <li>Ijazah dan transkrip nilai resmi kampus asal</li>
                        <li>Surat keterangan pindah atau riwayat PDDikti</li>
                        <li>Silabus atau deskripsi mata kuliah terdahulu</li>
                      </ul>
                    </div>
                  </div>
                </div>

                {/* Official Accreditation & RPL Document Buttons */}
                <div
                  className="rounded-xl p-4"
                  style={{
                    backgroundColor: "var(--md-surface-1)",
                    border: "1px solid var(--md-outline-variant)",
                  }}
                >
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[13px] font-extrabold" style={{ color: "var(--md-on-surface)" }}>
                      Dokumen Legalitas &amp; Akreditasi STIMI YAPMI
                    </span>
                    <span className="text-[12px]" style={{ color: "var(--md-on-surface-variant)" }}>
                      Klik untuk melihat rincian &amp; tautan verifikasi resmi
                    </span>
                  </div>
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                    {(["rpl", "prodi", "pts"] as LegalDocKey[]).map((key) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => openLegalDoc(key)}
                        className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-[10px] px-3 py-2 text-[13px] font-bold whitespace-nowrap transition-colors"
                        style={{
                          backgroundColor: "var(--md-surface-2)",
                          color: "var(--md-primary)",
                          border: "1px solid var(--md-outline)",
                        }}
                      >
                        <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                          <polyline points="14 2 14 8 20 8" />
                        </svg>
                        <span>{LEGAL_DOCS[key].label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 5-Step Process (Structured Ordered Steps) */}
        <section id="alur" className="mx-auto max-w-[1280px] px-4 py-14 sm:px-5 lg:py-16">
          <div className="mb-8 max-w-[960px]">
            <h2 className="text-[26px] font-extrabold tracking-tight sm:text-[32px]">
              Tahapan Pendaftaran hingga Terbit SK Konversi
            </h2>
            <p className="mt-2 max-w-[740px] text-[14.5px]" style={{ color: "var(--md-on-surface-variant)" }}>
              Seluruh proses dipantau melalui akun masing-masing pendaftar hingga penetapan hasil oleh tim asesor dan pimpinan akademik.
            </p>
          </div>

          <ol
            className="grid grid-cols-1 gap-0 overflow-hidden rounded-xl sm:grid-cols-2 lg:grid-cols-5"
            style={{
              backgroundColor: "var(--md-surface-1)",
              border: "1px solid var(--md-outline-variant)",
            }}
          >
            {[
              {
                step: "01",
                title: "Daftar & Konfirmasi",
                desc: "Buat akun pendaftar, unggah bukti biaya pendaftaran, dan akses materi pengantar.",
              },
              {
                step: "02",
                title: "Modul LMS Klaster",
                desc: "Pelajari materi video ringkas dan kerjakan kuis untuk memperoleh sertifikat kelulusan STIMI.",
              },
              {
                step: "03",
                title: "Evaluasi Diri F03",
                desc: "Ajukan klaim mata kuliah beserta bukti kerja atau sertifikat REKSA untuk dinilai asesor.",
              },
              {
                step: "04",
                title: "Pleno & SK Konversi",
                desc: "Hasil asesmen diplenokan menjadi SK Hasil RPL. Mahasiswa berhak mengajukan sanggahan bila perlu.",
              },
              {
                step: "05",
                title: "Kuliah Sisa & Wisuda",
                desc: "Selesaikan sisa mata kuliah dan tugas akhir hingga diwisuda sebagai Sarjana Manajemen (S.M.).",
              },
            ].map((st) => (
                <li
                  key={st.step}
                  className="flex flex-col border-b p-5 last:border-b-0 sm:border-r sm:even:border-r-0 lg:border-b-0 lg:border-r lg:even:border-r lg:last:border-r-0"
                  style={{ borderColor: "var(--md-outline-variant)" }}
                >
                <span className="mb-2 text-[13px] font-extrabold tabular-nums" style={{ color: "var(--md-primary)" }}>
                  Langkah {st.step}
                </span>
                <h3 className="mb-1.5 text-[15.5px] font-extrabold" style={{ color: "var(--md-on-surface)" }}>
                  {st.title}
                </h3>
                <p className="text-[13px] leading-relaxed" style={{ color: "var(--md-on-surface-variant)" }}>
                  {st.desc}
                </p>
              </li>
            ))}
          </ol>
        </section>

        {/* Klaster Catalog & LMS Support */}
        <section
          id="katalog-klaster"
          className="py-14 lg:py-18"
          style={{
            backgroundColor: "var(--md-surface-2)",
            borderTop: "1px solid var(--md-outline-variant)",
            borderBottom: "1px solid var(--md-outline-variant)",
          }}
        >
          <div className="mx-auto max-w-[1280px] px-4 sm:px-5">
            <div className="mb-7 flex flex-col justify-between gap-3 md:flex-row md:items-end">
              <div>
                <h2 className="text-[26px] font-extrabold tracking-tight sm:text-[32px]">
                  Katalog Klaster Mata Kuliah S1 Manajemen
                </h2>
                <p className="mt-2 max-w-[660px] text-[14.5px]" style={{ color: "var(--md-on-surface-variant)" }}>
                  Pilih bidang peminatan sesuai pengalaman kerja Anda untuk melihat contoh mata kuliah dan dokumen bukti yang diakui.
                </p>
              </div>
              <Link
                href={`/register?klaster=${activeKlaster}`}
                className="inline-flex min-h-[42px] shrink-0 items-center rounded-[10px] px-4 py-2 text-[13px] font-bold transition-opacity hover:opacity-90"
                style={{
                  backgroundColor: "var(--md-primary)",
                  color: "var(--md-on-primary)",
                }}
              >
                Ajukan Klaster Ini
              </Link>
            </div>

            <div role="tablist" aria-label="Pilihan klaster manajemen" className="mb-5 flex flex-wrap gap-2">
              {KLASTER_DATA.map((k) => {
                const isSelected = activeKlaster === k.id;
                return (
                  <button
                    key={k.id}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => setActiveKlaster(k.id)}
                    className="min-h-[42px] rounded-[10px] px-4 py-2 text-[13.5px] font-bold transition-colors"
                    style={{
                      border: isSelected ? "1.5px solid var(--md-primary)" : "1px solid var(--md-outline-variant)",
                      backgroundColor: isSelected ? "var(--md-primary)" : "var(--md-surface-1)",
                      color: isSelected ? "var(--md-on-primary)" : "var(--md-on-surface)",
                    }}
                  >
                    {k.name}
                  </button>
                );
              })}
            </div>

            <div
              className="mb-5 rounded-xl p-5"
              style={{
                backgroundColor: "var(--md-surface-1)",
                border: "1px solid var(--md-outline-variant)",
              }}
            >
              <div className="mb-1 flex items-center gap-2.5">
                <span
                  className="rounded px-2 py-0.5 text-[11px] font-bold"
                  style={{
                    backgroundColor: "var(--md-primary-container)",
                    color: "var(--md-on-primary-container)",
                  }}
                >
                  {selectedKlaster.code}
                </span>
                <h3 className="text-[17.5px] font-extrabold" style={{ color: "var(--md-on-surface)" }}>
                  {selectedKlaster.name}
                </h3>
              </div>
              <p className="text-[14px]" style={{ color: "var(--md-on-surface-variant)" }}>
                {selectedKlaster.desc}
              </p>
            </div>

            <div className="mb-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {selectedKlaster.courses.map((c) => (
                <div
                  key={c.kode}
                  className="flex flex-col rounded-xl p-5"
                  style={{
                    backgroundColor: "var(--md-surface-1)",
                    border: "1px solid var(--md-outline-variant)",
                  }}
                >
                  <div className="mb-2 flex items-center justify-between">
                    <span className="font-mono text-[12px] font-bold" style={{ color: "var(--md-primary)" }}>
                      {c.kode}
                    </span>
                    <span
                      className="rounded px-2 py-0.5 text-[11px] font-semibold tabular-nums"
                      style={{ backgroundColor: "var(--md-surface-2)", color: "var(--md-on-surface-variant)" }}
                    >
                      {c.sks} SKS · Sem. {c.semester}
                    </span>
                  </div>
                  <h4 className="mb-3 text-[15px] font-extrabold leading-snug" style={{ color: "var(--md-on-surface)" }}>
                    {c.nama}
                  </h4>
                  <div className="mt-auto pt-3" style={{ borderTop: "1px solid var(--md-outline-variant)" }}>
                    <p className="mb-1 text-[11px] font-bold" style={{ color: "var(--md-on-surface)" }}>
                      Contoh bukti pendukung:
                    </p>
                    <p className="text-[12.5px] leading-relaxed" style={{ color: "var(--md-on-surface-variant)" }}>
                      {c.evidence}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            {/* LMS Support Split Box */}
            <div
              className="grid grid-cols-1 items-center overflow-hidden rounded-xl lg:grid-cols-12"
              style={{
                backgroundColor: "var(--md-surface-1)",
                border: "1px solid var(--md-outline)",
              }}
            >
              <div className="aspect-[16/10] w-full overflow-hidden lg:col-span-4 lg:h-full lg:aspect-auto">
                <img
                  src="/images/worker-flexible-study.webp"
                  alt="Pekerja mengikuti materi pembelajaran mandiri REKSA STIMI lewat laptop"
                  width={960}
                  height={540}
                  loading="lazy"
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="flex flex-col justify-between gap-5 p-6 sm:p-8 lg:col-span-8 lg:flex-row lg:items-center">
                <div className="max-w-[600px]">
                  <h4 className="mb-2 text-[19px] font-extrabold" style={{ color: "var(--md-on-surface)" }}>
                    Belum Memiliki Sertifikat Pelatihan Formal?
                  </h4>
                  <p className="text-[14px] leading-relaxed" style={{ color: "var(--md-on-surface-variant)" }}>
                    Anda tetap dapat mendaftar. Di dalam REKSA STIMI tersedia <strong>Pembelajaran Singkat Mandiri (LMS) per klaster</strong> yang dapat diakses fleksibel sepulang kerja, berisi video materi dan kuis evaluasi. Peserta yang lulus langsung menerima <strong>Sertifikat Kompetensi Resmi STIMI YAPMI</strong> sebagai bukti sah pengajuan SKS.
                  </p>
                </div>
                <Link
                  href="/register"
                  className="inline-flex min-h-[44px] shrink-0 items-center justify-center rounded-[10px] px-5 py-3 text-[13.5px] font-bold whitespace-nowrap transition-opacity hover:opacity-90"
                  style={{
                    backgroundColor: "var(--md-primary)",
                    color: "var(--md-on-primary)",
                  }}
                >
                  Daftar &amp; Akses Modul
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* Combined Legalitas & FAQ (2-Column Editorial Layout) */}
        <section id="legalitas-faq" className="mx-auto max-w-[1280px] px-4 py-14 sm:px-5 lg:py-18">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-12">
            {/* Left: Legalitas & Verifikasi */}
            <div className="lg:col-span-5">
              <h2 className="mb-3 text-[26px] font-extrabold tracking-tight sm:text-[30px]">
                Dasar Hukum &amp; Keabsahan Ijazah
              </h2>
              <p className="mb-6 text-[14.5px] leading-relaxed" style={{ color: "var(--md-on-surface-variant)" }}>
                Seluruh asesmen RPL di STIMI YAPMI Makassar mengikuti ketentuan resmi Kemendikbudristek dan dilaporkan ke pangkalan data nasional.
              </p>

              <div className="space-y-5">
                {[
                  {
                    title: "Permendikbudristek No. 41 Tahun 2021",
                    body: "Penyelenggaraan RPL Tipe A sesuai petunjuk teknis Dirjen Diktiristek dan pelaporan resmi melalui sistem SIERRA serta PDDikti.",
                  },
                  {
                    title: "Akreditasi BAN-PT \"Baik Sekali\"",
                    body: "Institusi STIMI YAPMI Makassar dan Program Studi S1 Manajemen berstatus terakreditasi resmi, sah untuk kebutuhan karier ASN, BUMN, maupun swasta.",
                  },
                  {
                    title: "Verifikasi Keaslian SK & Sertifikat via QR",
                    body: "Setiap SK Hasil RPL, Transkrip Konversi, dan Sertifikat Matrikulasi dilengkapi token QR Code publik agar dapat dicek keasliannya oleh instansi pengguna.",
                  },
                ].map((item, idx) => (
                  <div
                    key={idx}
                    className="pl-4"
                    style={{ borderLeft: "3px solid var(--md-primary)" }}
                  >
                    <h3 className="text-[15.5px] font-extrabold" style={{ color: "var(--md-on-surface)" }}>
                      {item.title}
                    </h3>
                    <p className="mt-1 text-[13.5px] leading-relaxed" style={{ color: "var(--md-on-surface-variant)" }}>
                      {item.body}
                    </p>
                  </div>
                ))}
              </div>

              <div className="mt-6">
                <Link
                  href="/verify/dokumen"
                  className="inline-flex min-h-[42px] items-center rounded-[10px] px-4 py-2 text-[13.5px] font-bold"
                  style={{
                    backgroundColor: "var(--md-surface-1)",
                    color: "var(--md-primary)",
                    border: "1px solid var(--md-outline)",
                  }}
                >
                  Cek Keaslian Dokumen QR
                </Link>
              </div>
            </div>

            {/* Right: FAQ Accordion */}
            <div className="lg:col-span-7">
              <h2 className="mb-5 text-[24px] font-extrabold tracking-tight sm:text-[28px]">
                Pertanyaan yang Sering Diajukan
              </h2>

              <div className="flex flex-col gap-3">
                {FAQS.map((faq, index) => {
                  const isOpen = activeFaq === index;
                  return (
                    <div
                      key={index}
                      className="overflow-hidden rounded-xl"
                      style={{
                        backgroundColor: "var(--md-surface-1)",
                        border: "1px solid var(--md-outline-variant)",
                      }}
                    >
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        onClick={() => setActiveFaq(isOpen ? null : index)}
                        className="flex min-h-[52px] w-full items-center justify-between gap-4 px-5 py-3.5 text-left text-[14.5px] font-bold"
                        style={{ color: "var(--md-on-surface)", background: "transparent", border: "none" }}
                      >
                        <span>{faq.q}</span>
                        <svg
                          aria-hidden="true"
                          width="18"
                          height="18"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          style={{
                            flexShrink: 0,
                            color: "var(--md-primary)",
                            transform: isOpen ? "rotate(180deg)" : "rotate(0deg)",
                            transition: "transform 0.2s ease",
                          }}
                        >
                          <polyline points="6 9 12 15 18 9" />
                        </svg>
                      </button>
                      {isOpen && (
                        <div
                          className="px-5 pt-3 pb-4 text-[13.5px] leading-relaxed"
                          style={{
                            color: "var(--md-on-surface-variant)",
                            borderTop: "1px solid var(--md-outline-variant)",
                          }}
                        >
                          {faq.a}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* Bottom Solid Campus CTA */}
        <section className="mx-auto max-w-[1280px] px-4 pb-16 sm:px-5">
          <div
            className="flex flex-col justify-between gap-6 rounded-2xl p-7 sm:p-10 lg:flex-row lg:items-center"
            style={{
              backgroundColor: "#062b66",
              color: "#ffffff",
            }}
          >
            <div className="max-w-[660px]">
              <h2 className="mb-2 text-[24px] font-extrabold tracking-tight text-white sm:text-[30px]">
                Pendaftaran RPL S1 Manajemen Periode Aktif Telah Dibuka
              </h2>
              <p className="text-[14.5px] leading-relaxed text-blue-100">
                Buat akun pendaftaran dalam 1 menit atau konsultasikan riwayat pekerjaan Anda bersama tim panitia RPL STIMI YAPMI Makassar.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <Link
                href="/register"
                className="inline-flex min-h-[44px] items-center justify-center rounded-[10px] bg-white px-6 py-3 text-[14.5px] font-extrabold transition-opacity hover:opacity-95"
                style={{ color: "#062b66" }}
              >
                Mulai Pendaftaran
              </Link>
              <a
                href="https://wa.me/628998701617?text=Halo%20Panitia%20RPL%20STIMI%20YAPMI,%20saya%20ingin%20konsultasi%20jalur%20RPL"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] items-center justify-center rounded-[10px] border border-white/35 bg-white/10 px-5 py-3 text-[14px] font-bold text-white transition-colors hover:bg-white/20"
              >
                Chat WhatsApp Panitia
              </a>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer
        style={{
          borderTop: "1px solid var(--md-outline-variant)",
          backgroundColor: "var(--md-surface-1)",
        }}
      >
        <div className="mx-auto flex max-w-[1280px] flex-col justify-between gap-6 px-4 py-8 sm:px-5 md:flex-row md:items-center">
          <div className="flex items-center gap-3.5">
            <img src="/logo_stimi.png" alt="Logo STIMI YAPMI Makassar" width={44} height={44} loading="lazy" className="h-11 w-11 object-contain" />
            <div>
              <p className="text-[14.5px] font-extrabold" style={{ color: "var(--md-on-surface)" }}>
                STIMI YAPMI Makassar · Sistem REKSA RPL
              </p>
              <p className="text-[12.5px]" style={{ color: "var(--md-on-surface-variant)" }}>
                Jl. Perintis Kemerdekaan KM. 9, Tamalanrea, Kota Makassar, Sulawesi Selatan 90245
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-5 text-[12.5px] font-semibold" style={{ color: "var(--md-on-surface-variant)" }}>
            <Link href="/verify/dokumen" className="py-1 hover:underline">
              Verifikasi Dokumen QR
            </Link>
            <Link href="/login" className="py-1 hover:underline">
              Portal Masuk
            </Link>
            <Link href="/register" className="py-1 hover:underline">
              Daftar RPL
            </Link>
            <span>© 2026 STIMI YAPMI Makassar</span>
          </div>
        </div>
      </footer>

      {/* Legalitas & Akreditasi Info Modal */}
      {selectedLegalDoc && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="legal-modal-title"
          onClick={() => setActiveLegalDoc(null)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ backgroundColor: "rgba(6, 20, 46, 0.6)" }}
        >
          <div
            ref={modalRef}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[520px] rounded-[16px] p-6"
            style={{
              backgroundColor: "var(--md-surface-1)",
              border: "1px solid var(--md-outline)",
              boxShadow: "var(--md-shadow-3)",
            }}
          >
            <div className="mb-3 flex items-start justify-between gap-4">
              <div>
                <div className="text-[12px] font-bold" style={{ color: "var(--md-primary)" }}>
                  {selectedLegalDoc.issuer}
                </div>
                <h3 id="legal-modal-title" className="mt-1 text-[18px] font-extrabold" style={{ color: "var(--md-on-surface)" }}>
                  {selectedLegalDoc.title}
                </h3>
              </div>
              <button
                ref={modalCloseRef}
                type="button"
                aria-label="Tutup informasi dokumen"
                onClick={() => setActiveLegalDoc(null)}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px]"
                style={{
                  backgroundColor: "var(--md-surface-2)",
                  color: "var(--md-on-surface)",
                  border: "1px solid var(--md-outline-variant)",
                }}
              >
                <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </div>

            <p className="mb-5 text-[14px] leading-relaxed" style={{ color: "var(--md-on-surface-variant)" }}>
              {selectedLegalDoc.summary}
            </p>

            <div className="flex flex-wrap items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setActiveLegalDoc(null)}
                className="inline-flex min-h-[42px] items-center rounded-[10px] px-4 py-2 text-[13px] font-bold"
                style={{
                  backgroundColor: "var(--md-surface-2)",
                  color: "var(--md-on-surface)",
                  border: "1px solid var(--md-outline-variant)",
                }}
              >
                Tutup
              </button>
              <a
                href={selectedLegalDoc.verifyUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[42px] items-center rounded-[10px] px-4 py-2 text-[13px] font-bold transition-opacity hover:opacity-90"
                style={{
                  backgroundColor: "var(--md-primary)",
                  color: "var(--md-on-primary)",
                }}
              >
                {selectedLegalDoc.verifyLabel}
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
