"use client";

import Link from "next/link";
import { PageHero } from "@/components/dashboard/UIComponents";
import { useFeedback } from "@/components/dashboard/FeedbackProvider";
import { IconBarChart } from "@/components/dashboard/DashboardIcons";
import { StatusBadge } from "../_components/StatusBadge";
import { ApplicantListFilters } from "../_components/ApplicantListFilters";
import { ApplicantListPagination } from "../_components/ApplicantListPagination";
import { useApplicantList } from "../_components/useApplicantList";

export default function NilaiAsesmenPage() {
  const { toast } = useFeedback();
  const {
    q, setQ, period, setPeriod, statusRpl, setStatusRpl, page, setPage,
    resetToFirstPage, query,
  } = useApplicantList();

  const { data, isLoading, error } = query;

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
        title="Nilai & Asesmen Mahasiswa"
        subtitle="Progres evaluasi, hasil asesmen, dan pelaporan transkrip mahasiswa RPL."
        tone="success"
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
                <th style={{ ...thStyle, minWidth: 200 }}>Informasi Mahasiswa</th>
                <th style={{ ...thStyle, minWidth: 160 }}>No. Registrasi</th>
                <th style={{ ...thStyle, minWidth: 320 }}>Pelaporan & Transkrip</th>
                <th style={{ ...thStyle, textAlign: "center" }}>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan={5} style={{ padding: "40px 16px", textAlign: "center", color: "var(--md-on-surface-variant)" }}>
                    Memuat data...
                  </td>
                </tr>
              ) : error ? (
                <tr>
                  <td colSpan={5} style={{ padding: "40px 16px", textAlign: "center", color: "var(--md-error)", fontWeight: 600 }}>
                    {error.message}
                  </td>
                </tr>
              ) : data && data.data.length > 0 ? (
                data.data.map((item, index) => (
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
                            background: "var(--md-success-container)",
                            color: "var(--md-success)",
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
                          <p style={{ fontSize: 11.5, color: "var(--md-on-surface-variant)", margin: "2px 0 0 0" }}>{item.periodName || "-"}</p>
                        </div>
                      </div>
                    </td>
                    <td style={{ padding: "14px 16px" }}>
                      <p style={{ fontFamily: "monospace", fontSize: 11.5, fontWeight: 600, color: "var(--md-on-surface)", margin: "0 0 2px 0" }}>
                        NIK: {item.identity?.nik || "-"}
                      </p>
                      <p style={{ fontFamily: "monospace", fontSize: 11.5, fontWeight: 600, color: "var(--md-success)", margin: 0 }}>
                        REG: {item.registrationNumber || item.nim || "-"}
                      </p>
                    </td>
                    <td style={{ padding: "14px 16px" }}>
                      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                        {[
                          { label: "F02 (Matkul)", val: item.progress.f02Status },
                          { label: "F03 (Evaluasi Diri)", val: item.progress.f03Status },
                          { label: "Asesmen Kompetensi", val: item.progress.assessmentStatus },
                          { label: "Hasil Pleno", val: item.progress.resultStatus },
                        ].map((prog) => (
                          <div key={prog.label}>
                            <p style={{ fontSize: 10, fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.04em", color: "var(--md-on-surface-variant)", margin: "0 0 3px 0" }}>
                              {prog.label}
                            </p>
                            <StatusBadge value={prog.val} />
                          </div>
                        ))}
                      </div>
                    </td>
                    <td style={{ padding: "14px 16px" }}>
                      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 6 }}>
                        <Link
                          href={`/dashboard/admin/mahasiswa/${item.id}#asesmen`}
                          className="reksa-btn"
                          style={{
                            minHeight: 30,
                            padding: "0 11px",
                            fontSize: 11.5,
                            background: "var(--md-success-container)",
                            color: "var(--md-success)",
                          }}
                        >
                          Lihat Nilai
                        </Link>
                        <button
                          className="reksa-btn reksa-btn-secondary"
                          style={{ minHeight: 30, padding: "0 11px", fontSize: 11.5 }}
                          onClick={() => toast.info("Fitur cetak transkrip akan tersedia pada tahap selanjutnya.")}
                          type="button"
                        >
                          Cetak Transkrip
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={5} style={{ padding: "48px 16px", textAlign: "center", color: "var(--md-on-surface-variant)" }}>
                    <div style={{ display: "inline-flex", marginBottom: 10, opacity: 0.6 }}><IconBarChart size={28} /></div>
                    <p style={{ fontWeight: 700, fontSize: 14.5, color: "var(--md-on-surface)", margin: "0 0 4px 0" }}>Belum Ada Data Asesmen</p>
                    <p style={{ fontSize: 13, margin: 0 }}>Data asesmen akan muncul setelah ada pendaftar.</p>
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
