"use client";

import Link from "next/link";
import { PageHero } from "@/components/dashboard/UIComponents";
import { useFeedback } from "@/components/dashboard/FeedbackProvider";
import { IconCheckCircle, IconFolder } from "@/components/dashboard/DashboardIcons";
import { StatusBadge } from "../_components/StatusBadge";
import { ApplicantListFilters } from "../_components/ApplicantListFilters";
import { ApplicantListPagination } from "../_components/ApplicantListPagination";
import { useApplicantList } from "../_components/useApplicantList";

export default function PusatDownloadPage() {
  const { toast } = useFeedback();
  const {
    q, setQ, period, setPeriod, statusRpl, setStatusRpl, page, setPage,
    resetToFirstPage, query,
  } = useApplicantList();

  const { data, isLoading, error } = query;
  const TOTAL_DOCS = 5;

  const thStyle: React.CSSProperties = {
    padding: "12px 16px",
    textAlign: "left",
    fontSize: 11,
    fontWeight: 700,
    textTransform: "uppercase",
    letterSpacing: "0.04em",
    color: "var(--md-on-surface-variant)",
    whiteSpace: "nowrap",
    background: "var(--md-surface-2)",
    borderBottom: "1px solid var(--md-outline-variant)",
  };

  return (
    <div style={{ width: "100%", margin: "0 auto" }}>
      <PageHero
        title="Pusat Download & Berkas"
        subtitle="Status kelengkapan dokumen fisik dan administratif mahasiswa RPL."
        tone="info"
      />

      <ApplicantListFilters
        q={q} setQ={setQ}
        period={period} setPeriod={setPeriod}
        statusRpl={statusRpl} setStatusRpl={setStatusRpl}
        resetToFirstPage={resetToFirstPage}
        data={data}
      />

      <div className="md-card" style={{ overflow: "hidden", padding: 0, borderRadius: 14 }}>
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
            <thead>
              <tr>
                <th style={{ ...thStyle, width: 48, textAlign: "center" }}>No</th>
                <th style={{ ...thStyle, minWidth: 200 }}>Nama Pendaftar</th>
                <th style={{ ...thStyle, minWidth: 160 }}>No. Registrasi</th>
                <th style={{ ...thStyle, minWidth: 180 }}>Status Berkas</th>
                <th style={{ ...thStyle }}>Tahapan</th>
                <th style={{ ...thStyle, textAlign: "center" }}>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan={6} style={{ padding: "40px 16px", textAlign: "center", color: "var(--md-on-surface-variant)" }}>
                    Memuat data...
                  </td>
                </tr>
              ) : error ? (
                <tr>
                  <td colSpan={6} style={{ padding: "40px 16px", textAlign: "center", color: "var(--md-error)", fontWeight: 600 }}>
                    {error.message}
                  </td>
                </tr>
              ) : data && data.data.length > 0 ? (
                data.data.map((item, index) => {
                  const uploaded = item.documents.filter((d) => Boolean(d.fileName)).length;
                  const pct = Math.round((uploaded / TOTAL_DOCS) * 100);
                  const complete = uploaded >= TOTAL_DOCS;

                  return (
                    <tr
                      key={item.id}
                      className="account-table-row"
                      style={{ borderBottom: "1px solid var(--md-outline-variant)" }}
                    >
                      <td style={{ padding: "14px 16px", textAlign: "center", fontWeight: 600, color: "var(--md-on-surface-variant)", fontSize: 12.5, fontVariantNumeric: "tabular-nums" }}>
                        {(page - 1) * 10 + index + 1}
                      </td>
                      <td style={{ padding: "14px 16px" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                          <div
                            style={{
                              width: 36,
                              height: 36,
                              borderRadius: 10,
                              background: "var(--md-info-container)",
                              color: "var(--md-info)",
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              fontWeight: 700,
                              fontSize: 14,
                              flexShrink: 0,
                            }}
                          >
                            {item.name.slice(0, 1).toUpperCase()}
                          </div>
                          <div>
                            <p style={{ fontWeight: 700, color: "var(--md-on-surface)", margin: 0 }}>{item.name || "-"}</p>
                            <p style={{ fontSize: 11.5, color: "var(--md-on-surface-variant)", margin: "2px 0 0 0" }}>
                              {item.email || item.contact?.email || "-"}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td style={{ padding: "14px 16px" }}>
                        <p style={{ fontFamily: "monospace", fontSize: 11.5, fontWeight: 600, color: "var(--md-info)", margin: "0 0 2px 0" }}>
                          {item.registrationNumber || item.nim || "-"}
                        </p>
                        <p style={{ fontSize: 11.5, color: "var(--md-on-surface-variant)", margin: 0 }}>{item.periodName || "-"}</p>
                      </td>
                      <td style={{ padding: "14px 16px" }}>
                        <p
                          style={{
                            fontSize: 11.5,
                            fontWeight: 700,
                            color: complete ? "var(--md-success)" : "var(--md-on-surface-variant)",
                            margin: "0 0 6px 0",
                            display: "inline-flex",
                            alignItems: "center",
                            gap: 5,
                            fontVariantNumeric: "tabular-nums",
                          }}
                        >
                          {uploaded} / {TOTAL_DOCS} Dokumen
                          {complete && <IconCheckCircle size={13} />}
                        </p>
                        <div style={{ width: 120, height: 6, background: "var(--md-outline-variant)", borderRadius: 999, overflow: "hidden" }}>
                          <div
                            style={{
                              width: `${pct}%`,
                              height: "100%",
                              background: complete ? "var(--md-success)" : "var(--md-info)",
                              borderRadius: 999,
                            }}
                          />
                        </div>
                      </td>
                      <td style={{ padding: "14px 16px" }}>
                        <StatusBadge value={item.statusRpl} />
                      </td>
                      <td style={{ padding: "14px 16px" }}>
                        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 6 }}>
                          <Link
                            href={`/dashboard/admin/mahasiswa/${item.id}#dokumen`}
                            className="reksa-btn"
                            style={{
                              minHeight: 30,
                              padding: "0 11px",
                              fontSize: 11.5,
                              background: "var(--md-info-container)",
                              color: "var(--md-info)",
                            }}
                          >
                            Detail Berkas
                          </Link>
                          <button
                            className="reksa-btn reksa-btn-secondary"
                            style={{ minHeight: 30, padding: "0 11px", fontSize: 11.5 }}
                            onClick={() => toast.info("Fitur unduh ZIP seluruh berkas akan tersedia pada tahap selanjutnya.")}
                            type="button"
                          >
                            Download ZIP
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={6} style={{ padding: "48px 16px", textAlign: "center", color: "var(--md-on-surface-variant)" }}>
                    <div style={{ display: "inline-flex", marginBottom: 10, opacity: 0.6 }}><IconFolder size={28} /></div>
                    <p style={{ fontWeight: 700, fontSize: 14.5, color: "var(--md-on-surface)", margin: "0 0 4px 0" }}>Belum Ada Data Berkas</p>
                    <p style={{ fontSize: 13, margin: 0 }}>Data dokumen akan muncul setelah ada pendaftar.</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <ApplicantListPagination page={page} setPage={setPage} data={data} />
    </div>
  );
}
