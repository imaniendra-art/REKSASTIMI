import React from "react";

type IconProps = {
  size?: number;
  className?: string;
  style?: React.CSSProperties;
};

const baseProps = (size: number, className?: string, style?: React.CSSProperties) => ({
  width: size,
  height: size,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.85,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  className,
  style,
  "aria-hidden": true as const,
});

export function IconHome({ size = 18, className, style }: IconProps) {
  return (
    <svg {...baseProps(size, className, style)}>
      <path d="M3 10.5 12 3l9 7.5" />
      <path d="M5 9.5V20a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9.5" />
      <path d="M9.5 21v-6h5v6" />
    </svg>
  );
}

export function IconUsers({ size = 18, className, style }: IconProps) {
  return (
    <svg {...baseProps(size, className, style)}>
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  );
}

export function IconGraduation({ size = 18, className, style }: IconProps) {
  return (
    <svg {...baseProps(size, className, style)}>
      <path d="M22 10v6M2 10l10-5 10 5-10 5z" />
      <path d="M6 12v5c0 2 3 3 6 3s6-1 6-3v-5" />
    </svg>
  );
}

export function IconClipboardCheck({ size = 18, className, style }: IconProps) {
  return (
    <svg {...baseProps(size, className, style)}>
      <rect x="8" y="2" width="8" height="4" rx="1" />
      <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
      <path d="m9 14 2 2 4-4" />
    </svg>
  );
}

export function IconMonitor({ size = 18, className, style }: IconProps) {
  return (
    <svg {...baseProps(size, className, style)}>
      <rect x="2" y="3" width="20" height="14" rx="2" />
      <path d="M8 21h8M12 17v4" />
    </svg>
  );
}

export function IconFileText({ size = 18, className, style }: IconProps) {
  return (
    <svg {...baseProps(size, className, style)}>
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <polyline points="14 2 14 8 20 8" />
      <line x1="8" y1="13" x2="16" y2="13" />
      <line x1="8" y1="17" x2="14" y2="17" />
    </svg>
  );
}

export function IconFolder({ size = 18, className, style }: IconProps) {
  return (
    <svg {...baseProps(size, className, style)}>
      <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
    </svg>
  );
}

export function IconWallet({ size = 18, className, style }: IconProps) {
  return (
    <svg {...baseProps(size, className, style)}>
      <path d="M21 12V7H5a2 2 0 0 1 0-4h14v4" />
      <path d="M3 5v14a2 2 0 0 0 2 2h16v-5" />
      <path d="M18 12a2 2 0 0 0 0 4h4v-4z" />
    </svg>
  );
}

export function IconCalendar({ size = 18, className, style }: IconProps) {
  return (
    <svg {...baseProps(size, className, style)}>
      <rect x="3" y="4" width="18" height="18" rx="2" />
      <line x1="16" y1="2" x2="16" y2="6" />
      <line x1="8" y1="2" x2="8" y2="6" />
      <line x1="3" y1="10" x2="21" y2="10" />
    </svg>
  );
}

export function IconShield({ size = 18, className, style }: IconProps) {
  return (
    <svg {...baseProps(size, className, style)}>
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
      <path d="m9 12 2 2 4-4" />
    </svg>
  );
}

export function IconReceipt({ size = 18, className, style }: IconProps) {
  return (
    <svg {...baseProps(size, className, style)}>
      <path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1z" />
      <line x1="8" y1="9" x2="16" y2="9" />
      <line x1="8" y1="13" x2="14" y2="13" />
    </svg>
  );
}

export function IconDownload({ size = 18, className, style }: IconProps) {
  return (
    <svg {...baseProps(size, className, style)}>
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <polyline points="7 10 12 15 17 10" />
      <line x1="12" y1="15" x2="12" y2="3" />
    </svg>
  );
}

export function IconBarChart({ size = 18, className, style }: IconProps) {
  return (
    <svg {...baseProps(size, className, style)}>
      <line x1="18" y1="20" x2="18" y2="10" />
      <line x1="12" y1="20" x2="12" y2="4" />
      <line x1="6" y1="20" x2="6" y2="14" />
    </svg>
  );
}

export function IconScale({ size = 18, className, style }: IconProps) {
  return (
    <svg {...baseProps(size, className, style)}>
      <path d="M16 16l3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1z" />
      <path d="M2 16l3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1z" />
      <path d="M7 21h10M12 3v18M3 7h18" />
    </svg>
  );
}

export function IconSettings({ size = 18, className, style }: IconProps) {
  return (
    <svg {...baseProps(size, className, style)}>
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.09a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.09a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
    </svg>
  );
}

export function IconGlobe({ size = 16, className, style }: IconProps) {
  return (
    <svg {...baseProps(size, className, style)}>
      <circle cx="12" cy="12" r="10" />
      <line x1="2" y1="12" x2="22" y2="12" />
      <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
    </svg>
  );
}

export function IconLock({ size = 14, className, style }: IconProps) {
  return (
    <svg {...baseProps(size, className, style)}>
      <rect x="3" y="11" width="18" height="11" rx="2" />
      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
    </svg>
  );
}

export function IconMenu({ size = 20, className, style }: IconProps) {
  return (
    <svg {...baseProps(size, className, style)}>
      <line x1="4" y1="7" x2="20" y2="7" />
      <line x1="4" y1="12" x2="20" y2="12" />
      <line x1="4" y1="17" x2="20" y2="17" />
    </svg>
  );
}

export function IconClose({ size = 18, className, style }: IconProps) {
  return (
    <svg {...baseProps(size, className, style)}>
      <line x1="18" y1="6" x2="6" y2="18" />
      <line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  );
}

export function IconChevronRight({ size = 14, className, style }: IconProps) {
  return (
    <svg {...baseProps(size, className, style)}>
      <polyline points="9 18 15 12 9 6" />
    </svg>
  );
}

export function IconChevronLeft({ size = 14, className, style }: IconProps) {
  return (
    <svg {...baseProps(size, className, style)}>
      <polyline points="15 18 9 12 15 6" />
    </svg>
  );
}

export function IconChevronDown({ size = 15, className, style }: IconProps) {
  return (
    <svg {...baseProps(size, className, style)}>
      <polyline points="6 9 12 15 18 9" />
    </svg>
  );
}

export function IconSearch({ size = 16, className, style }: IconProps) {
  return (
    <svg {...baseProps(size, className, style)}>
      <circle cx="11" cy="11" r="8" />
      <line x1="21" y1="21" x2="16.65" y2="16.65" />
    </svg>
  );
}

export function IconFilter({ size = 15, className, style }: IconProps) {
  return (
    <svg {...baseProps(size, className, style)}>
      <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" />
    </svg>
  );
}

export function IconArrowRight({ size = 15, className, style }: IconProps) {
  return (
    <svg {...baseProps(size, className, style)}>
      <line x1="5" y1="12" x2="19" y2="12" />
      <polyline points="12 5 19 12 12 19" />
    </svg>
  );
}

export function IconCheckCircle({ size = 18, className, style }: IconProps) {
  return (
    <svg {...baseProps(size, className, style)}>
      <circle cx="12" cy="12" r="10" />
      <path d="m9 12 2 2 4-4" />
    </svg>
  );
}

export function IconAlertTriangle({ size = 18, className, style }: IconProps) {
  return (
    <svg {...baseProps(size, className, style)}>
      <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
      <line x1="12" y1="9" x2="12" y2="13" />
      <line x1="12" y1="17" x2="12.01" y2="17" />
    </svg>
  );
}

export function IconInfo({ size = 18, className, style }: IconProps) {
  return (
    <svg {...baseProps(size, className, style)}>
      <circle cx="12" cy="12" r="10" />
      <line x1="12" y1="16" x2="12" y2="12" />
      <line x1="12" y1="8" x2="12.01" y2="8" />
    </svg>
  );
}

export function IconXCircle({ size = 18, className, style }: IconProps) {
  return (
    <svg {...baseProps(size, className, style)}>
      <circle cx="12" cy="12" r="10" />
      <line x1="15" y1="9" x2="9" y2="15" />
      <line x1="9" y1="9" x2="15" y2="15" />
    </svg>
  );
}

export function IconPrinter({ size = 16, className, style }: IconProps) {
  return (
    <svg {...baseProps(size, className, style)}>
      <polyline points="6 9 6 2 18 2 18 9" />
      <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
      <rect x="6" y="14" width="12" height="8" />
    </svg>
  );
}

export function IconUserCheck({ size = 18, className, style }: IconProps) {
  return (
    <svg {...baseProps(size, className, style)}>
      <path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
      <circle cx="8.5" cy="7" r="4" />
      <polyline points="17 11 19 13 23 9" />
    </svg>
  );
}

export function renderMenuSvg(label: string, size = 18) {
  const l = label.toLowerCase();
  if (l.includes("dashboard") || l.includes("command center") || l.includes("panel kendali") || l.includes("beranda")) {
    return <IconHome size={size} />;
  }
  if (l.includes("sk generator") || l.includes("f02") || l.includes("aplikasi") || l.includes("laporan") || l.includes("ekspor") || l.includes("cv") || l.includes("riwayat")) {
    return <IconFileText size={size} />;
  }
  if (l.includes("dokumen")) {
    return <IconFolder size={size} />;
  }
  if (l.includes("kuitansi") || l.includes("tanda terima")) {
    return <IconReceipt size={size} />;
  }
  if (l.includes("keuangan") || l.includes("dana") || l.includes("bayar") || l.includes("validasi") || l.includes("rekap")) {
    return <IconWallet size={size} />;
  }
  if (l.includes("tarif") || l.includes("rekening") || l.includes("pengaturan")) {
    return <IconSettings size={size} />;
  }
  if (l.includes("f03") || l.includes("rekognisi")) {
    return <IconScale size={size} />;
  }
  if (l.includes("asesmen") || l.includes("nilai") || l.includes("evaluasi") || l.includes("test")) {
    return l.includes("lms") ? <IconMonitor size={size} /> : <IconBarChart size={size} />;
  }
  if (l.includes("download") || l.includes("unduh")) {
    return <IconDownload size={size} />;
  }
  if (l.includes("penilai") || l.includes("asesor")) {
    return <IconUserCheck size={size} />;
  }
  if (l.includes("akademik") || l.includes("kurikulum") || l.includes("matkul") || l.includes("klaster")) {
    return <IconGraduation size={size} />;
  }
  if (l.includes("lms") || l.includes("matrikulasi")) {
    return <IconMonitor size={size} />;
  }
  if (l.includes("periode")) {
    return <IconCalendar size={size} />;
  }
  if (l.includes("akun") || l.includes("user") || l.includes("keamanan")) {
    return <IconShield size={size} />;
  }
  if (l.includes("mahasiswa") || l.includes("pendaftar")) {
    return <IconUsers size={size} />;
  }
  if (l.includes("biodata") || l.includes("identitas") || l.includes("profil")) {
    return <IconClipboardCheck size={size} />;
  }
  return <IconFileText size={size} />;
}
