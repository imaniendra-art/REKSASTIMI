import type { Role } from "@/types/roles";

export type MenuItem = {
  label: string;
  href: string;
  description: string;
  tone: "primary" | "success" | "warning" | "danger" | "info" | "dark" | "secondary";
  icon?: string;
  children?: Omit<MenuItem, "children">[];
};

export const workflowSteps = [
  "PENDAFTARAN",
  "PEMBAYARAN",
  "LENGKAPI CV",
  "ASESMEN F02",
  "EVALUASI F03",
  "ASESMEN KOMPETENSI",
  "EVALUASI PENILAI",
  "KONFIRMASI HASIL",
  "SIAP PLENO",
  "LULUS"
] as const;

export const roleMenu: Record<Role, MenuItem[]> = {
  admin: [
    {
      label: "Portal Command Center",
      href: "/dashboard/admin",
      description: "Ringkasan seluruh proses RPL.",
      tone: "primary"
    },
    {
      label: "Manajemen Mahasiswa",
      href: "/dashboard/admin/mahasiswa",
      description: "Ringkasan pendaftar dan statistik.",
      tone: "primary",
      children: [
        {
          label: "Data Pendaftar",
          href: "/dashboard/admin/mahasiswa/data-pendaftar",
          description: "Master data dan progres pendaftar.",
          tone: "primary"
        },
        {
          label: "Pusat Download",
          href: "/dashboard/admin/mahasiswa/pusat-download",
          description: "Status berkas dan unduh dokumen.",
          tone: "info"
        },
        {
          label: "Nilai Asesmen",
          href: "/dashboard/admin/mahasiswa/nilai-asesmen",
          description: "Transkrip dan pelaporan.",
          tone: "success"
        }
      ]
    },
    {
      label: "Manajemen Akademik",
      href: "/dashboard/akademik",
      description: "Kurikulum, mata kuliah RPL, dan klaster.",
      tone: "success",
      children: [
        {
          label: "Master Kurikulum",
          href: "/dashboard/akademik/kurikulum",
          description: "Database seluruh mata kuliah prodi.",
          tone: "primary"
        },
        {
          label: "Mata Kuliah RPL",
          href: "/dashboard/akademik/matkul-rpl",
          description: "Daftar mata kuliah jalur RPL.",
          tone: "success"
        },
        {
          label: "Data Klaster",
          href: "/dashboard/akademik/klaster",
          description: "Rumpun ilmu untuk plotting penilai.",
          tone: "info"
        }
      ]
    },
    {
      label: "Manajemen Penilai",
      href: "/dashboard/admin/penilai",
      description: "Data penilai dan plotting f03.",
      tone: "danger",
      children: [
        {
          label: "Data Penilai",
          href: "/dashboard/admin/penilai/data-penilai",
          description: "Data penilai dan mapping keahlian.",
          tone: "danger"
        },
        {
          label: "Plotting F03",
          href: "/dashboard/admin/plotting-f03",
          description: "Tugaskan mahasiswa ke penilai sesuai klaster.",
          tone: "warning"
        },
        {
          label: "Hasil Penilaian F03",
          href: "/dashboard/admin/hasil-penilaian-f03",
          description: "Daftar hasil penilaian F03.",
          tone: "info"
        },
        {
          label: "Finalisasi Hasil RPL",
          href: "/dashboard/admin/finalisasi-rpl",
          description: "Draf konversi, sanggahan, dan pleno RPL.",
          tone: "success"
        }
      ]
    },
    {
      label: "Manajemen Asesmen (LMS)",
      href: "/dashboard/admin/lms",
      description: "Materi dan bank soal asesmen kompetensi.",
      tone: "warning"
    },
    {
      label: "SK Generator RPL",
      href: "/dashboard/admin/sk-generator",
      description: "Kelola SK dan dokumen legal RPL sejak periode dibuka.",
      tone: "secondary"
    },
    {
      label: "Pusat Dokumen RPL",
      href: "/dashboard/admin/dokumen-rpl",
      description: "Kelola kesiapan, penomoran, dan cetak dokumen RPL.",
      tone: "info"
    },
    {
      label: "Keuangan",
      href: "/dashboard/keuangan",
      description: "Validasi pembayaran dan rekap dana.",
      tone: "success",
      children: [
        {
          label: "Laporan & Ekspor Kas",
          href: "/dashboard/keuangan/laporan",
          description: "Rekapitulasi keuangan dan ekspor laporan kas.",
          tone: "primary"
        },
        {
          label: "Kuitansi & Tanda Terima",
          href: "/dashboard/keuangan/kuitansi",
          description: "Cetak bukti kuitansi pembayaran resmi.",
          tone: "info"
        },
        {
          label: "Tarif & Rekening",
          href: "/dashboard/keuangan/tarif",
          description: "Konfigurasi biaya pendaftaran dan rekening bank.",
          tone: "success"
        }
      ]
    },
    {
      label: "Periode",
      href: "/dashboard/admin/periode",
      description: "Buka/tutup batch pendaftaran.",
      tone: "secondary"
    },
    {
      label: "Pusat Akun",
      href: "/dashboard/admin/users",
      description: "Pengguna, role, dan keamanan sistem.",
      tone: "dark",
      children: [
        {
          label: "Daftar Akun Pengelola",
          href: "/dashboard/admin/users/pengelola",
          description: "Super admin, keuangan, akademik, dan penilai.",
          tone: "dark"
        },
        {
          label: "Daftar Akun Mahasiswa",
          href: "/dashboard/admin/users/mahasiswa",
          description: "Daftar akun mahasiswa RPL.",
          tone: "info"
        }
      ]
    }
  ],
  akademik: [
    {
      label: "Data Akademik",
      href: "/dashboard/akademik",
      description: "Manajemen kurikulum dan klaster ilmu.",
      tone: "primary"
    },
    {
      label: "Master Kurikulum",
      href: "/dashboard/akademik/kurikulum",
      description: "Database seluruh mata kuliah prodi.",
      tone: "primary"
    },
    {
      label: "Mata Kuliah RPL",
      href: "/dashboard/akademik/matkul-rpl",
      description: "Daftar mata kuliah jalur RPL.",
      tone: "success"
    },
    {
      label: "Data Klaster",
      href: "/dashboard/akademik/klaster",
      description: "Rumpun ilmu untuk plotting penilai.",
      tone: "info"
    },
    {
      label: "Manajemen Asesmen (LMS)",
      href: "/dashboard/akademik/lms",
      description: "Materi pembelajaran, video, PDF, dan bank soal per klaster.",
      tone: "warning"
    },
    {
      label: "Monitoring Skor LMS",
      href: "/dashboard/akademik/lms/monitoring",
      description: "Audit nilai mentah vs akhir dan progres uji kompetensi.",
      tone: "success"
    },
    {
      label: "Evaluasi Pleno",
      href: "/dashboard/akademik/evaluasi",
      description: "Konfirmasi hasil dan finalisasi akademik.",
      tone: "warning"
    }
  ],
  keuangan: [
    {
      label: "Panel Kendali & Validasi",
      href: "/dashboard/keuangan",
      description: "Monitoring arus kas dan validasi cepat mutasi bank.",
      tone: "primary"
    },
    {
      label: "Laporan & Ekspor Kas",
      href: "/dashboard/keuangan/laporan",
      description: "Rekapitulasi keuangan dan ekspor laporan kas pendaftar.",
      tone: "primary"
    },
    {
      label: "Kuitansi & Tanda Terima",
      href: "/dashboard/keuangan/kuitansi",
      description: "Cetak bukti kuitansi pembayaran resmi mahasiswa.",
      tone: "primary"
    },
    {
      label: "Pengaturan Tarif & Rekening",
      href: "/dashboard/keuangan/tarif",
      description: "Konfigurasi biaya pendaftaran dan rekening bank kampus.",
      tone: "primary"
    }
  ],
  penilai: [
    {
      label: "Dashboard Penilai",
      href: "/dashboard/penilai",
      description: "Daftar asesmen per klaster.",
      tone: "primary"
    },
    {
      label: "Biodata Profil",
      href: "/dashboard/penilai/biodata",
      description: "Pengaturan profil penilai.",
      tone: "primary"
    },
    {
      label: "Histori Penilaian",
      href: "/dashboard/penilai/riwayat",
      description: "Riwayat asesmen yang sudah selesai.",
      tone: "dark"
    }
  ],
  mahasiswa: [
    {
      label: "Dashboard Mahasiswa",
      href: "/dashboard/mahasiswa",
      description: "Roadmap dan status proses RPL.",
      tone: "primary"
    },
    {
      label: "Keuangan Mahasiswa",
      href: "/dashboard/mahasiswa/keuangan",
      description: "Tagihan dan bukti pembayaran.",
      tone: "danger"
    },
    {
      label: "Biodata Diri Mahasiswa",
      href: "/dashboard/mahasiswa/biodata",
      description: "Data diri, orang tua, dan alamat.",
      tone: "primary"
    },
    {
      label: "CV Riwayat",
      href: "/dashboard/mahasiswa/cv",
      description: "Pendidikan, pekerjaan, dan organisasi.",
      tone: "warning"
    },
    {
      label: "Form F01",
      href: "/dashboard/mahasiswa/f01",
      description: "Petunjuk pemohon dan persetujuan F-01.",
      tone: "primary"
    },
    {
      label: "Form F02",
      href: "/dashboard/mahasiswa/f02",
      description: "Pemilihan mata kuliah RPL.",
      tone: "success"
    },
    {
      label: "Form F03",
      href: "/dashboard/mahasiswa/f03",
      description: "Evaluasi diri dan portofolio.",
      tone: "secondary"
    },
    {
      label: "Test Kompetensi RPL",
      href: "/dashboard/mahasiswa/asesmen",
      description: "Ujian dan capaian pembelajaran.",
      tone: "info"
    },
    {
      label: "Pusat Download",
      href: "/dashboard/mahasiswa/download",
      description: "Unduh berkas RPL.",
      tone: "dark"
    }
  ]
};

export function getMenuIcon(label: string, icon?: string) {
  if (icon) return icon;
  const l = label.toLowerCase();
  if (l.includes("dashboard") || l.includes("command center") || l.includes("panel kendali") || l.includes("beranda")) return "🏠";
  if (l.includes("biodata") || l.includes("identitas") || l.includes("profil")) return "📋";
  if (l.includes("keuangan") || l.includes("dana") || l.includes("bayar") || l.includes("validasi") || l.includes("rekap")) return "💰";
  if (l.includes("kuitansi") || l.includes("tanda terima")) return "🧾";
  if (l.includes("laporan") || l.includes("ekspor")) return "📑";
  if (l.includes("tarif") || l.includes("rekening") || l.includes("pengaturan")) return "⚙️";
  if (l.includes("cv") || l.includes("riwayat")) return "📜";
  if (l.includes("f02") || l.includes("aplikasi")) return "📝";
  if (l.includes("f03") || l.includes("rekognisi")) return "⚖️";
  if (l.includes("asesmen") || l.includes("nilai") || l.includes("evaluasi") || l.includes("test")) return "📊";
  if (l.includes("download") || l.includes("unduh")) return "📥";
  if (l.includes("penilai") || l.includes("asesor")) return "👨‍🏫";
  if (l.includes("akademik") || l.includes("kurikulum") || l.includes("matkul") || l.includes("klaster")) return "🎓";
  if (l.includes("lms") || l.includes("matrikulasi")) return "💻";
  if (l.includes("periode")) return "📅";
  if (l.includes("akun") || l.includes("user")) return "👤";
  if (l.includes("mahasiswa") || l.includes("pendaftar")) return "👨‍🎓";
  return "📌";
}
