"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { approveF01Action } from "./actions";
import { IconArrowRight, IconCheckCircle, IconPrinter } from "@/components/dashboard/DashboardIcons";

type F01ApprovalCardProps = {
  initialApproved: boolean;
  initialApprovedAt: string | null;
};

export function F01ApprovalCard({ initialApproved, initialApprovedAt }: F01ApprovalCardProps) {
  const router = useRouter();
  const [checked, setChecked] = useState(initialApproved);
  const [approved, setApproved] = useState(initialApproved);
  const [approvedAt, setApprovedAt] = useState<string | null>(initialApprovedAt);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleApprove() {
    if (!checked) {
      setError("Silakan centang pernyataan persetujuan terlebih dahulu.");
      return;
    }

    setLoading(true);
    setError("");

    const result = await approveF01Action(true);
    if (result.success) {
      setApproved(true);
      setApprovedAt(result.approvedAt || new Date().toISOString());
      router.refresh();
    } else {
      setError(result.error || "Gagal menyimpan persetujuan Form F-01.");
    }
    setLoading(false);
  }

  const formattedDate = approvedAt
    ? new Intl.DateTimeFormat("id-ID", {
        day: "numeric",
        month: "long",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      }).format(new Date(approvedAt))
    : null;

  return (
    <section
      style={{
        background: "var(--md-surface-1)",
        border: "1px solid var(--md-outline-variant)",
        borderRadius: 12,
        overflow: "hidden",
      }}
    >
      <div
        style={{
          padding: "16px 20px",
          borderBottom: "1px solid var(--md-outline-variant)",
          background: "var(--md-surface-2)",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: 8,
        }}
      >
        <div>
          <p
            style={{
              margin: 0,
              fontSize: 12,
              fontWeight: 700,
              letterSpacing: "0.06em",
              textTransform: "uppercase",
              color: approved ? "var(--md-success)" : "var(--md-primary)",
            }}
          >
            Pernyataan Pemohon
          </p>
          <h2 style={{ margin: "2px 0 0", fontSize: 16, fontWeight: 700, color: "var(--md-on-surface)" }}>
            Persetujuan Formulir Petunjuk Pemohon (F-01)
          </h2>
        </div>

        <span
          style={{
            fontSize: 12,
            fontWeight: 700,
            padding: "4px 10px",
            borderRadius: 6,
            background: approved ? "var(--md-success-container)" : "var(--md-warning-container)",
            color: approved ? "var(--md-success)" : "var(--md-warning)",
            border: "1px solid var(--md-outline-variant)",
          }}
        >
          {approved ? "Telah Disetujui" : "Menunggu Persetujuan"}
        </span>
      </div>

      <div style={{ padding: "20px 22px", display: "flex", flexDirection: "column", gap: 16 }}>
        {approved ? (
          <>
            <div
              style={{
                display: "flex",
                alignItems: "flex-start",
                gap: 12,
                padding: "14px 16px",
                borderRadius: 10,
                background: "var(--md-success-container)",
                border: "1px solid var(--md-outline-variant)",
                color: "var(--md-success)",
              }}
            >
              <span style={{ display: "flex", flexShrink: 0, marginTop: 2 }}>
                <IconCheckCircle size={18} />
              </span>
              <div>
                <p style={{ margin: 0, fontSize: 14, fontWeight: 700, color: "var(--md-on-surface)" }}>
                  Dokumen Aplikasi RPL (F-01) sudah aktif di Pusat Download
                </p>
                <p style={{ margin: "4px 0 0", fontSize: 13, color: "var(--md-on-surface-variant)", lineHeight: 1.5 }}>
                  {formattedDate
                    ? `Disetujui pada ${formattedDate}. Anda sekarang dapat membuka dan mencetak dokumen resmi F-01 kapan saja.`
                    : "Anda sekarang dapat membuka dan mencetak dokumen resmi F-01 kapan saja."}
                </p>
              </div>
            </div>

            <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
              <a
                href="/mahasiswa/cetak-f01"
                target="_blank"
                rel="noopener noreferrer"
                className="reksa-btn reksa-btn-primary"
              >
                <IconPrinter size={15} />
                <span>Buka Cetak F-01</span>
              </a>
              <Link href="/dashboard/mahasiswa/download" className="reksa-btn reksa-btn-secondary">
                <span>Buka Pusat Download</span>
              </Link>
              <Link href="/dashboard/mahasiswa/f02" className="reksa-btn reksa-btn-secondary">
                <span>Lanjut ke Form F-02</span>
                <IconArrowRight size={14} />
              </Link>
            </div>
          </>
        ) : (
          <>
            <label
              style={{
                display: "flex",
                alignItems: "flex-start",
                gap: 12,
                padding: "14px 16px",
                borderRadius: 10,
                background: "var(--md-surface-2)",
                border: checked ? "1px solid var(--md-primary)" : "1px solid var(--md-outline)",
                cursor: "pointer",
              }}
            >
              <input
                type="checkbox"
                checked={checked}
                onChange={(e) => {
                  setChecked(e.target.checked);
                  if (error) setError("");
                }}
                style={{
                  width: 18,
                  height: 18,
                  marginTop: 2,
                  flexShrink: 0,
                  accentColor: "var(--md-primary)",
                  cursor: "pointer",
                }}
              />
              <span style={{ fontSize: 14, lineHeight: 1.55, color: "var(--md-on-surface)", fontWeight: 500 }}>
                Saya menyatakan telah membaca, memahami, dan menyetujui seluruh isi{" "}
                <strong>Formulir Petunjuk Pemohon (F-01)</strong>, daftar mata kuliah Program Studi S1 Manajemen,
                skema pengakuan hasil asesmen, serta persyaratan dan ketentuan biaya RPL Tipe A STIMI YAPMI Makassar.
              </span>
            </label>

            {error && (
              <div
                style={{
                  padding: "10px 14px",
                  borderRadius: 10,
                  background: "var(--md-error-container)",
                  color: "var(--md-error)",
                  border: "1px solid var(--md-error)",
                  fontSize: 13,
                  fontWeight: 600,
                }}
              >
                {error}
              </div>
            )}

            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 12 }}>
              <p style={{ margin: 0, fontSize: 13, color: "var(--md-on-surface-variant)" }}>
                Setelah disetujui, dokumen <strong>Aplikasi RPL (F-01)</strong> otomatis terbuka di Pusat Download.
              </p>
              <button
                type="button"
                disabled={loading || !checked}
                onClick={handleApprove}
                className="reksa-btn reksa-btn-primary"
                style={{ minHeight: 42, padding: "0 20px", fontSize: 14 }}
              >
                {loading ? "Menyimpan..." : "Setujui & Aktifkan Form F-01"}
              </button>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
