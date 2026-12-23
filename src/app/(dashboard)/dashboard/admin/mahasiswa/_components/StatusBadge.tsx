/* ── StatusBadge — Tema STIMI YAPMI (Light/Dark Safe, Tanpa Emoji) ── */

type BadgeConfig = { bg: string; text: string; dot: string };

const toneByValue: Record<string, BadgeConfig> = {
  PENDAFTARAN:        { bg: "var(--md-surface-2)",           text: "var(--md-on-surface-variant)", dot: "var(--md-outline)" },
  LENGKAPI_CV:        { bg: "var(--md-warning-container)",   text: "var(--md-warning)",            dot: "var(--md-warning)" },
  PEMBAYARAN:         { bg: "var(--md-primary-container)",   text: "var(--md-on-primary-container)", dot: "var(--md-primary)" },
  ASESMEN_F02:        { bg: "var(--md-info-container)",      text: "var(--md-info)",               dot: "var(--md-info)" },
  ASESMEN_KOMPETENSI: { bg: "var(--md-primary-container)",   text: "var(--md-on-primary-container)", dot: "var(--md-primary)" },
  EVALUASI_F03:       { bg: "var(--md-info-container)",      text: "var(--md-info)",               dot: "var(--md-info)" },
  EVALUASI_ASESOR:    { bg: "var(--md-info-container)",      text: "var(--md-info)",               dot: "var(--md-info)" },
  KONFIRMASI_HASIL:   { bg: "var(--md-warning-container)",   text: "var(--md-warning)",            dot: "var(--md-warning)" },
  SIAP_PLENO:         { bg: "var(--md-success-container)",   text: "var(--md-success)",            dot: "var(--md-success)" },
  LULUS:              { bg: "var(--md-success-container)",   text: "var(--md-success)",            dot: "var(--md-success)" },
  DITERIMA:           { bg: "var(--md-success-container)",   text: "var(--md-success)",            dot: "var(--md-success)" },
  DITOLAK:            { bg: "var(--md-error-container)",     text: "var(--md-error)",              dot: "var(--md-error)" },
  PROSES:             { bg: "var(--md-warning-container)",   text: "var(--md-warning)",            dot: "var(--md-warning)" },
  BELUM_BAYAR:        { bg: "var(--md-surface-2)",           text: "var(--md-on-surface-variant)", dot: "var(--md-outline)" },
  BELUM:              { bg: "var(--md-surface-2)",           text: "var(--md-on-surface-variant)", dot: "var(--md-outline)" },
  DRAFT:              { bg: "var(--md-warning-container)",   text: "var(--md-warning)",            dot: "var(--md-warning)" },
  SUBMITTED:          { bg: "var(--md-primary-container)",   text: "var(--md-on-primary-container)", dot: "var(--md-primary)" },
  DINILAI:            { bg: "var(--md-success-container)",   text: "var(--md-success)",            dot: "var(--md-success)" },
  SELESAI:            { bg: "var(--md-success-container)",   text: "var(--md-success)",            dot: "var(--md-success)" },
  KONFIRMASI:         { bg: "var(--md-warning-container)",   text: "var(--md-warning)",            dot: "var(--md-warning)" },
  SIAP_PLENO_RESULT:  { bg: "var(--md-success-container)",   text: "var(--md-success)",            dot: "var(--md-success)" },
};

const defaultConfig: BadgeConfig = {
  bg: "var(--md-surface-2)",
  text: "var(--md-on-surface-variant)",
  dot: "var(--md-outline)",
};

function formatLabel(value: string) {
  if (value === "ASESMEN_F02") return "FORM F01 & F02";
  return value.replace(/_/g, " ").replace("ASESOR", "PENILAI");
}

export function StatusBadge({ value }: { value: string }) {
  const config = toneByValue[value] ?? defaultConfig;

  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 6,
        padding: "3px 9px",
        borderRadius: 6,
        background: config.bg,
        color: config.text,
        fontSize: 10.5,
        fontWeight: 700,
        textTransform: "uppercase",
        letterSpacing: "0.04em",
        whiteSpace: "nowrap",
        fontFamily: "inherit",
      }}
    >
      <span
        aria-hidden="true"
        style={{
          width: 6,
          height: 6,
          borderRadius: "50%",
          background: config.dot,
          flexShrink: 0,
        }}
      />
      {formatLabel(value)}
    </span>
  );
}
