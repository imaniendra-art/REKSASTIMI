"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertNotice, PageHero } from "@/components/dashboard/UIComponents";
import { useFeedback } from "@/components/dashboard/FeedbackProvider";
import { IconArrowRight } from "@/components/dashboard/DashboardIcons";
import Link from "next/link";
import { CHECKLIST_AWAL_PERIODE, CHECKLIST_HILIR_PERIODE, SK_LABELS, type SkType } from "@/lib/rpl-sk";

const STATUS_LABELS: Record<string, string> = {
  DRAFT: "Draft",
  FINAL: "Final",
  REVISI: "Revisi",
  DIBATALKAN: "Dibatalkan",
};

export default function SkGeneratorPage() {
  const { toast } = useFeedback();
  const queryClient = useQueryClient();
  const [processingType, setProcessingType] = useState<string | null>(null);
  const [batchLoading, setBatchLoading] = useState(false);

  const {
    data = null,
    isLoading: loading,
    error: queryError,
  } = useQuery({
    queryKey: ["admin_sk_generator"],
    queryFn: async () => {
      const res = await fetch("/api/admin/sk-generator");
      if (!res.ok) throw new Error("Gagal mengambil data SK. Pastikan ada periode aktif.");
      const json = await res.json();
      return json.data as any;
    },
  });
  const error = queryError instanceof Error ? queryError.message : "";
  const fetchData = () => queryClient.invalidateQueries({ queryKey: ["admin_sk_generator"] });

  const handleGenerateDraft = async (skType: string) => {
    try {
      setProcessingType(skType);
      const res = await fetch("/api/admin/sk-generator/draft", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          skType,
          periodId: data?.period?._id || (data?.skList?.length > 0 ? data.skList[0].periodId : undefined),
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message);

      toast.success(json.message || "Draft SK berhasil dibuat.");
      fetchData();
    } catch (err: any) {
      toast.error(err.message || "Gagal membuat draft SK.");
    } finally {
      setProcessingType(null);
    }
  };

  const handleGenerateBatch = async () => {
    try {
      setBatchLoading(true);
      const res = await fetch("/api/admin/sk-generator/draft-batch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ periodId: data?.period?._id }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message);
      toast.success(json.message || "Draft SK awal periode berhasil disiapkan.");
      fetchData();
    } catch (err: any) {
      toast.error(err.message || "Gagal menyiapkan draft batch.");
    } finally {
      setBatchLoading(false);
    }
  };

  if (loading) {
    return (
      <div style={{ padding: 40, textAlign: "center", color: "var(--md-on-surface-variant)" }}>
        Memuat modul SK Generator...
      </div>
    );
  }

  const summaryCards = data
    ? [
        { label: "Total SK", value: data.summary.total, dot: "var(--md-primary)" },
        { label: "Belum Dibuat", value: data.summary.belumAdaAwalPeriode, dot: "var(--md-error)" },
        { label: "Draft / Revisi", value: data.summary.draft + data.summary.perluRevisi, dot: "var(--md-info)" },
        { label: "Sudah Final", value: data.summary.final, dot: "var(--md-success)" },
      ]
    : [];

  const renderChecklistRow = (type: SkType, statusMap: Record<string, string>) => {
    const status = statusMap?.[type] || "Belum Ada";
    const label = SK_LABELS[type];
    const skItem = data.skList.find((s: any) => s.skType === type && s.status !== "DIBATALKAN");
    const badgeBg =
      status === "Belum Ada"
        ? "var(--md-error-container)"
        : status === "FINAL"
        ? "var(--md-success-container)"
        : "var(--md-primary-container)";
    const badgeColor =
      status === "Belum Ada"
        ? "var(--md-error)"
        : status === "FINAL"
        ? "var(--md-success)"
        : "var(--md-on-primary-container)";

    return (
      <div
        key={type}
        style={{
          padding: 13,
          borderRadius: 12,
          border: "1px solid var(--md-outline-variant)",
          background: status === "FINAL" ? "var(--md-success-container)" : "var(--md-surface-2)",
        }}
      >
        <div style={{ fontSize: 13, fontWeight: 700, color: "var(--md-on-surface)", marginBottom: 8 }}>{label}</div>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
          <span
            style={{
              fontSize: 11,
              fontWeight: 700,
              padding: "3px 8px",
              borderRadius: 6,
              background: badgeBg,
              color: badgeColor,
            }}
          >
            {STATUS_LABELS[status] || status}
          </span>
          {status === "Belum Ada" || !skItem ? (
            <button
              type="button"
              onClick={() => handleGenerateDraft(type)}
              disabled={processingType === type}
              className="reksa-btn reksa-btn-primary"
              style={{ minHeight: 30, padding: "0 12px", fontSize: 11.5 }}
            >
              {processingType === type ? "Memproses..." : "Buat Draft"}
            </button>
          ) : (
            <Link
              href={`/dashboard/admin/sk-generator/${skItem._id}`}
              style={{
                fontSize: 12,
                fontWeight: 700,
                color: "var(--md-primary)",
                textDecoration: "none",
                display: "inline-flex",
                alignItems: "center",
                gap: 4,
              }}
            >
              Kelola <IconArrowRight size={13} />
            </Link>
          )}
        </div>
      </div>
    );
  };

  return (
    <div style={{ width: "100%", paddingBottom: 40 }}>
      <PageHero
        title="SK Generator RPL"
        subtitle={data?.period?.namaPeriode ? `Kelola Surat Keputusan RPL · Periode ${data.period.namaPeriode}` : "Kelola Surat Keputusan RPL periode berjalan"}
        tone="info"
        rightContent={
          data?.summary?.belumAdaAwalPeriode > 0 ? (
            <button
              type="button"
              onClick={handleGenerateBatch}
              disabled={batchLoading}
              className="reksa-btn reksa-btn-primary"
            >
              {batchLoading
                ? "Menyiapkan..."
                : `Buat ${data.summary.belumAdaAwalPeriode} Draft SK Awal`}
            </button>
          ) : undefined
        }
      />

      {error && <AlertNotice tone="error" message={error} />}

      {data && (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5" style={{ marginBottom: 24 }}>
            {summaryCards.map((c) => (
              <div
                key={c.label}
                className="md-card"
                style={{ padding: "16px 18px", borderRadius: 14, display: "flex", flexDirection: "column", gap: 8 }}
              >
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
                  <span style={{ fontSize: 12, fontWeight: 600, color: "var(--md-on-surface-variant)" }}>{c.label}</span>
                  <span style={{ width: 8, height: 8, borderRadius: "50%", background: c.dot }} />
                </div>
                <span
                  style={{
                    fontSize: 28,
                    fontWeight: 800,
                    color: "var(--md-on-surface)",
                    fontVariantNumeric: "tabular-nums",
                  }}
                >
                  {c.value}
                </span>
              </div>
            ))}
          </div>

          <div style={{ display: "flex", gap: 20, flexWrap: "wrap", alignItems: "flex-start" }}>
            {/* Kolom Kiri: 6 SK Awal + 3 Dokumen Hilir */}
            <div style={{ flex: "1 1 360px", display: "flex", flexDirection: "column", gap: 18 }}>
              <div className="md-card" style={{ padding: 20, borderRadius: 14 }}>
                <h3 style={{ fontSize: 15, fontWeight: 700, color: "var(--md-on-surface)", margin: "0 0 4px" }}>
                  SK Awal Periode
                </h3>
                <p style={{ fontSize: 12, color: "var(--md-on-surface-variant)", margin: "0 0 14px", lineHeight: 1.5 }}>
                  Isi dasar keputusan disalin dari periode sebelumnya. Penilai yang bertugas dipilih di dalam{" "}
                  <strong>SK Tim Pengelola RPL</strong> dan <strong>SK Keahlian Penilai</strong>.
                </p>
                <div style={{ display: "flex", flexDirection: "column", gap: 9 }}>
                  {CHECKLIST_AWAL_PERIODE.map((type) => renderChecklistRow(type, data.checklistStatus))}
                </div>
              </div>

              <div className="md-card" style={{ padding: 20, borderRadius: 14 }}>
                <h3 style={{ fontSize: 15, fontWeight: 700, color: "var(--md-on-surface)", margin: "0 0 4px" }}>
                  SK Penugasan &amp; Hasil
                </h3>
                <p style={{ fontSize: 12, color: "var(--md-on-surface-variant)", margin: "0 0 14px", lineHeight: 1.5 }}>
                  Dapat difinalisasi setelah <strong>SK Tim Pengelola RPL</strong> dan{" "}
                  <strong>SK Keahlian Penilai</strong> berstatus Final.
                </p>
                <div style={{ display: "flex", flexDirection: "column", gap: 9 }}>
                  {CHECKLIST_HILIR_PERIODE.map((type) => renderChecklistRow(type, data.hilirStatus || {}))}
                </div>
              </div>
            </div>

            {/* Kolom Kanan: Tabel Semua SK Periode */}
            <div className="md-card" style={{ flex: "2 1 540px", overflow: "hidden", borderRadius: 14 }}>
              <div style={{ padding: "18px 20px", borderBottom: "1px solid var(--md-outline-variant)" }}>
                <h3 style={{ fontSize: 15, fontWeight: 700, color: "var(--md-on-surface)", margin: 0 }}>
                  Semua Dokumen &amp; SK Periode
                </h3>
              </div>

              <div style={{ overflowX: "auto" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left" }}>
                  <thead>
                    <tr style={{ background: "var(--md-surface-2)", borderBottom: "1px solid var(--md-outline-variant)" }}>
                      {["Tipe & Judul", "Nomor", "Status", "Aksi"].map((h, i) => (
                        <th
                          key={h}
                          style={{
                            padding: "12px 18px",
                            fontSize: 11.5,
                            fontWeight: 700,
                            color: "var(--md-on-surface-variant)",
                            textTransform: "uppercase",
                            letterSpacing: "0.04em",
                            textAlign: i === 3 ? "right" : "left",
                          }}
                        >
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {data.skList.length === 0 && (
                      <tr>
                        <td colSpan={4} style={{ padding: 36, textAlign: "center", color: "var(--md-on-surface-variant)" }}>
                          Belum ada draf SK pada periode ini. Klik <strong>Buat Draft SK Awal</strong> di atas.
                        </td>
                      </tr>
                    )}
                    {data.skList.map((sk: any) => (
                      <tr
                        key={sk._id}
                        className="account-table-row"
                        style={{ borderBottom: "1px solid var(--md-outline-variant)" }}
                      >
                        <td style={{ padding: "14px 18px" }}>
                          <div style={{ fontSize: 11, fontWeight: 700, color: "var(--md-primary)", marginBottom: 3 }}>
                            {SK_LABELS[sk.skType as SkType] || sk.skType}
                          </div>
                          <div style={{ fontSize: 13.5, fontWeight: 600, color: "var(--md-on-surface)" }}>
                            {sk.title}
                          </div>
                        </td>
                        <td style={{ padding: "14px 18px" }}>
                          <div
                            style={{
                              fontFamily: "monospace",
                              fontSize: 12.5,
                              color: sk.skNumber !== "-" ? "var(--md-on-surface)" : "var(--md-on-surface-variant)",
                            }}
                          >
                            {sk.skNumber === "-" ? "DRAFT" : sk.skNumber}
                          </div>
                        </td>
                        <td style={{ padding: "14px 18px" }}>
                          <span
                            style={{
                              fontSize: 11,
                              fontWeight: 700,
                              padding: "3px 8px",
                              borderRadius: 6,
                              background:
                                sk.status === "FINAL"
                                  ? "var(--md-success-container)"
                                  : sk.status === "DRAFT"
                                  ? "var(--md-primary-container)"
                                  : "var(--md-warning-container)",
                              color:
                                sk.status === "FINAL"
                                  ? "var(--md-success)"
                                  : sk.status === "DRAFT"
                                  ? "var(--md-on-primary-container)"
                                  : "var(--md-warning)",
                            }}
                          >
                            {STATUS_LABELS[sk.status] || sk.status}
                            {sk.version > 1 ? ` · Rev. ${sk.version}` : ""}
                          </span>
                        </td>
                        <td style={{ padding: "14px 18px", textAlign: "right", whiteSpace: "nowrap" }}>
                          <div style={{ display: "inline-flex", gap: 6 }}>
                            <Link
                              href={`/dashboard/admin/sk-generator/${sk._id}/preview`}
                              target="_blank"
                              className="reksa-btn reksa-btn-secondary"
                              style={{ minHeight: 30, padding: "0 10px", fontSize: 11.5 }}
                            >
                              Cetak
                            </Link>
                            <Link
                              href={`/dashboard/admin/sk-generator/${sk._id}`}
                              className="reksa-btn reksa-btn-primary"
                              style={{ minHeight: 30, padding: "0 10px", fontSize: 11.5 }}
                            >
                              Kelola
                            </Link>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
