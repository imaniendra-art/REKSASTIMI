"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertNotice, PageHero } from "@/components/dashboard/UIComponents";
import { useFeedback } from "@/components/dashboard/FeedbackProvider";
import { IconArrowRight } from "@/components/dashboard/DashboardIcons";
import Link from "next/link";
import { SK_LABELS, CHECKLIST_AWAL_PERIODE, SkType } from "@/lib/rpl-sk";

export default function SkGeneratorPage() {
  const { toast } = useFeedback();
  const queryClient = useQueryClient();
  const [processingType, setProcessingType] = useState<string | null>(null);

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
          periodId: data.skList.length > 0 ? data.skList[0].periodId : undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message);

      toast.success("Draft SK berhasil dibuat.");
      fetchData();
    } catch (err: any) {
      toast.error(err.message || "Gagal membuat draft SK.");
    } finally {
      setProcessingType(null);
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
        { label: "Total SK Periode Ini", value: data.summary.total, dot: "var(--md-primary)" },
        { label: "Belum Dibuat (Wajib)", value: data.summary.belumAdaAwalPeriode, dot: "var(--md-error)" },
        { label: "Draft / Revisi", value: data.summary.draft + data.summary.perluRevisi, dot: "var(--md-info)" },
        { label: "Final Tersimpan", value: data.summary.final, dot: "var(--md-success)" },
      ]
    : [];

  return (
    <div style={{ width: "100%", paddingBottom: 40 }}>
      <PageHero
        title="SK Generator RPL"
        subtitle="Kelola SK dan dokumen legal RPL sejak awal periode hingga Pleno."
        tone="info"
      />

      {error && <AlertNotice tone="error" message={error} />}

      {data && (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5" style={{ marginBottom: 24 }}>
            {summaryCards.map((c) => (
              <div
                key={c.label}
                className="md-card"
                style={{
                  padding: "16px 18px",
                  borderRadius: 14,
                  display: "flex",
                  flexDirection: "column",
                  gap: 8,
                }}
              >
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
                  <span style={{ fontSize: 12.5, color: "var(--md-on-surface-variant)", fontWeight: 600 }}>
                    {c.label}
                  </span>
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
            <div className="md-card" style={{ flex: "1 1 340px", padding: 20, borderRadius: 14 }}>
              <h3 style={{ fontSize: 15, fontWeight: 700, color: "var(--md-on-surface)", marginBottom: 6 }}>
                Checklist Dokumen Awal Periode
              </h3>
              <p style={{ fontSize: 12.5, color: "var(--md-on-surface-variant)", marginBottom: 16 }}>
                Dokumen berikut wajib diselesaikan sebelum proses RPL dilanjutkan ke tahap Plotting.
              </p>

              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                {CHECKLIST_AWAL_PERIODE.map((type) => {
                  const status = data.checklistStatus[type];
                  const label = SK_LABELS[type as SkType];
                  const skItem = data.skList.find((s: any) => s.skType === type);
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
                        padding: 14,
                        borderRadius: 12,
                        border: "1px solid var(--md-outline-variant)",
                        background: status === "FINAL" ? "var(--md-success-container)" : "var(--md-surface-2)",
                      }}
                    >
                      <div style={{ fontSize: 13.5, fontWeight: 700, color: "var(--md-on-surface)", marginBottom: 10 }}>
                        {label}
                      </div>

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
                          {status}
                        </span>

                        {status === "Belum Ada" ? (
                          <button
                            type="button"
                            onClick={() => handleGenerateDraft(type)}
                            disabled={processingType === type}
                            className="reksa-btn reksa-btn-primary"
                            style={{ minHeight: 32, padding: "0 12px", fontSize: 12 }}
                          >
                            {processingType === type ? "Memproses..." : "Generate Draft"}
                          </button>
                        ) : (
                          <Link
                            href={`/dashboard/admin/sk-generator/${skItem._id}`}
                            style={{
                              fontSize: 12.5,
                              fontWeight: 600,
                              color: "var(--md-primary)",
                              textDecoration: "none",
                              display: "inline-flex",
                              alignItems: "center",
                              gap: 4,
                            }}
                          >
                            Lihat Detail <IconArrowRight size={13} />
                          </Link>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="md-card" style={{ flex: "2 1 560px", overflow: "hidden", borderRadius: 14 }}>
              <div style={{ padding: "18px 20px", borderBottom: "1px solid var(--md-outline-variant)" }}>
                <h3 style={{ fontSize: 15, fontWeight: 700, color: "var(--md-on-surface)", margin: 0 }}>
                  Semua Dokumen & SK Periode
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
                          Belum ada draf SK yang di-generate pada periode ini.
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
                            {sk.skNumber}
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
                            {sk.status} (v{sk.version})
                          </span>
                        </td>
                        <td style={{ padding: "14px 18px", textAlign: "right" }}>
                          <Link
                            href={`/dashboard/admin/sk-generator/${sk._id}`}
                            className="reksa-btn reksa-btn-secondary"
                            style={{ minHeight: 32, padding: "0 12px", fontSize: 12 }}
                          >
                            Kelola
                          </Link>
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
