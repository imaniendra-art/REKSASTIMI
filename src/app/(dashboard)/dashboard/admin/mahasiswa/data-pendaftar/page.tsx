"use client";

import Link from "next/link";
import { PageHero, AlertNotice } from "@/components/dashboard/UIComponents";
import { useFeedback } from "@/components/dashboard/FeedbackProvider";
import { IconDownload, IconUsers } from "@/components/dashboard/DashboardIcons";
import { useState } from "react";
import { ApplicantForm } from "../_components/ApplicantForm";
import { StatusBadge } from "../_components/StatusBadge";
import { ApplicantListFilters } from "../_components/ApplicantListFilters";
import { ApplicantListPagination } from "../_components/ApplicantListPagination";
import { useApplicantList } from "../_components/useApplicantList";
import { useMutation, useQueryClient } from "@tanstack/react-query";

export default function DataPendaftarPage() {
  const {
    q, setQ, period, setPeriod, statusRpl, setStatusRpl, page, setPage,
    resetToFirstPage, params, query, deactivateMutation
  } = useApplicantList();

  const { data, isLoading, error } = query;
  const { confirm } = useFeedback();
  const [showCreate, setShowCreate] = useState(false);
  const [createdTempPassword, setCreatedTempPassword] = useState<{ username: string; password: string } | null>(null);

  const thStyle: React.CSSProperties = {
    padding: "13px 16px",
    textAlign: "left",
    fontSize: 10,
    fontWeight: 700,
    textTransform: "uppercase",
    letterSpacing: "0.08em",
    color: "var(--md-on-surface-variant)",
    whiteSpace: "nowrap",
    background: "var(--md-surface-2)",
    borderBottom: "1px solid var(--md-outline-variant)",
  };

  return (
    <div style={{ width: "100%", margin: "0 auto" }}>

      {/* ── Page Header ── */}
      <PageHero
        title="Daftar Pendaftar Mahasiswa"
        subtitle="Kelola biodata, pencarian, dan pengelolaan akun mahasiswa RPL."
        tone="primary"
        rightContent={
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
            <button
              className="reksa-btn reksa-btn-primary"
              onClick={() => setShowCreate(true)}
              type="button"
            >
              + Tambah Mahasiswa
            </button>
            <a
              className="reksa-btn reksa-btn-secondary"
              href={`/api/admin/mahasiswa?${params.toString()}&export=csv`}
              target="_blank"
              rel="noreferrer"
            >
              <IconDownload size={14} /> Export CSV
            </a>
          </div>
        }
      />

      {createdTempPassword && (
        <div style={{ marginBottom: 16 }}>
          <AlertNotice
            tone="success"
            message={`Akun ${createdTempPassword.username} dibuat. Password sementara (catat sekarang, tidak ditampilkan ulang): ${createdTempPassword.password}`}
          />
        </div>
      )}

      {/* ── Create Form ── */}
      {showCreate && (
        <div
          onClick={() => setShowCreate(false)}
          style={{ position: "fixed", inset: 0, zIndex: 9999, display: "flex", alignItems: "center", justifyContent: "center", padding: 16, background: "rgba(4,15,34,0.56)", backdropFilter: "blur(4px)" }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="md-card"
            style={{ width: "100%", maxWidth: 660, overflow: "hidden", borderRadius: 16, boxShadow: "var(--md-shadow-3)" }}
          >
            <div style={{ padding: "18px 22px", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, borderBottom: "1px solid var(--md-outline-variant)" }}>
              <div>
                <h2 style={{ fontWeight: 700, fontSize: 16, color: "var(--md-on-surface)", margin: 0 }}>Tambah Mahasiswa / Pendaftar</h2>
                <p style={{ fontSize: 12, marginTop: 2, marginBottom: 0, color: "var(--md-on-surface-variant)" }}>
                  Password sementara acak akan dibuat otomatis dan ditampilkan sekali setelah tersimpan.
                </p>
              </div>
              <button onClick={() => setShowCreate(false)} type="button" className="reksa-btn reksa-btn-secondary" style={{ minHeight: 32, fontSize: 12 }}>
                Tutup
              </button>
            </div>
            <CreateApplicantForm
              onSuccess={(tempInfo) => {
                setShowCreate(false);
                if (tempInfo) setCreatedTempPassword(tempInfo);
              }}
            />
          </div>
        </div>
      )}

      {/* ── Filters ── */}
      <ApplicantListFilters
        q={q} setQ={setQ}
        period={period} setPeriod={setPeriod}
        statusRpl={statusRpl} setStatusRpl={setStatusRpl}
        resetToFirstPage={resetToFirstPage}
        data={data}
      />

      {/* ── Table ── */}
      <div className="md-card animate-fade-up stagger-2" style={{ overflow: "hidden", padding: 0 }}>
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
            <thead>
              <tr>
                <th style={{ ...thStyle, width: 48, textAlign: "center" }}>No</th>
                <th style={{ ...thStyle, minWidth: 240 }}>Informasi Mahasiswa</th>
                <th style={{ ...thStyle, minWidth: 160 }}>No. Registrasi</th>
                <th style={{ ...thStyle }}>Status Tahapan</th>
                <th style={{ ...thStyle, textAlign: "center" }}>Aksi Kendali</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan={5} style={{ padding: "40px 16px", textAlign: "center", color: "var(--md-on-surface-variant)", fontSize: 13.5 }}>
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
                    style={{
                      borderBottom: "1px solid var(--md-outline-variant)",
                      background: item.userStatus === "nonaktif" ? "var(--md-surface-2)" : "transparent",
                      opacity: item.userStatus === "nonaktif" ? 0.65 : 1,
                    }}
                  >
                    {/* No */}
                    <td style={{ padding: "14px 16px", textAlign: "center", fontWeight: 600, color: "var(--md-on-surface-variant)", fontSize: 12.5, fontVariantNumeric: "tabular-nums" }}>
                      {(page - 1) * 10 + index + 1}
                    </td>

                    {/* Info */}
                    <td style={{ padding: "14px 16px" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                        <div
                          style={{
                            width: 36,
                            height: 36,
                            borderRadius: 10,
                            background: "var(--md-primary-container)",
                            color: "var(--md-on-primary-container)",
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
                          <p style={{ fontSize: 11.5, color: "var(--md-on-surface-variant)", margin: "2px 0 0 0" }}>{item.email || item.contact?.email || "-"}</p>
                          {item.contact?.phone && <p style={{ fontSize: 11.5, color: "var(--md-success)", fontWeight: 600, margin: 0 }}>{item.contact.phone}</p>}
                          {item.userStatus === "nonaktif" && (
                            <span style={{ display: "inline-flex", marginTop: 3, background: "var(--md-error-container)", color: "var(--md-error)", borderRadius: 6, padding: "2px 7px", fontSize: 10, fontWeight: 700, textTransform: "uppercase" }}>
                              NONAKTIF
                            </span>
                          )}
                        </div>
                      </div>
                    </td>

                    {/* Registrasi */}
                    <td style={{ padding: "14px 16px" }}>
                      <p style={{ fontFamily: "monospace", fontSize: 11.5, fontWeight: 600, color: "var(--md-on-surface)", margin: "0 0 2px 0" }}>
                        NIK: {item.identity?.nik || "-"}
                      </p>
                      <p style={{ fontFamily: "monospace", fontSize: 11.5, fontWeight: 600, color: "var(--md-primary)", margin: "0 0 2px 0" }}>
                        REG: {item.registrationNumber || item.nim || "-"}
                      </p>
                      <p style={{ fontSize: 11.5, color: "var(--md-on-surface-variant)", margin: 0 }}>{item.periodName || "-"}</p>
                    </td>

                    {/* Status */}
                    <td style={{ padding: "14px 16px" }}>
                      <StatusBadge value={item.statusRpl} />
                    </td>

                    {/* Actions */}
                    <td style={{ padding: "14px 16px" }}>
                      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 6 }}>
                        <Link
                          href={`/dashboard/admin/mahasiswa/${item.id}`}
                          className="reksa-btn reksa-btn-primary"
                          style={{ minHeight: 30, padding: "0 11px", fontSize: 11.5 }}
                        >
                          Lihat Detail
                        </Link>
                        <Link
                          href={`/dashboard/admin/mahasiswa/${item.id}?edit=1`}
                          className="reksa-btn reksa-btn-secondary"
                          style={{ minHeight: 30, padding: "0 11px", fontSize: 11.5 }}
                        >
                          Edit
                        </Link>
                        {item.userStatus !== "nonaktif" && (
                          <button
                            className="reksa-btn reksa-btn-danger"
                            style={{ minHeight: 30, padding: "0 11px", fontSize: 11.5 }}
                            onClick={async () => {
                              const ok = await confirm({
                                title: "Nonaktifkan Mahasiswa?",
                                message: `Yakin ingin menonaktifkan akun ${item.name}?`,
                                confirmLabel: "Nonaktifkan",
                                tone: "danger",
                              });
                              if (ok) deactivateMutation.mutate(item.id);
                            }}
                            type="button"
                          >
                            Nonaktifkan
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={5} style={{ padding: "48px 16px", textAlign: "center", color: "var(--md-on-surface-variant)" }}>
                    <div style={{ display: "inline-flex", marginBottom: 10, opacity: 0.6 }}><IconUsers size={28} /></div>
                    <p style={{ fontWeight: 700, fontSize: 14.5, color: "var(--md-on-surface)", margin: "0 0 4px 0" }}>Belum Ada Pendaftar</p>
                    <p style={{ fontSize: 13, margin: 0 }}>Data akan muncul setelah pendaftar ditambahkan.</p>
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

/* ── Inline Create Form helper ── */
function CreateApplicantForm({ onSuccess }: { onSuccess: (tempInfo?: { username: string; password: string }) => void }) {
  const queryClient = useQueryClient();
  const createMutation = useMutation({
    mutationFn: async (formData: FormData) => {
      const response = await fetch("/api/admin/mahasiswa", { method: "POST", body: formData });
      const body = await response.json();
      if (!response.ok) throw new Error(body.message ?? "Gagal menambah mahasiswa.");
      return body;
    },
    onSuccess: async (body) => {
      const tempInfo =
        body?.temporaryPassword && body?.data?.username
          ? { username: String(body.data.username), password: String(body.temporaryPassword) }
          : undefined;
      onSuccess(tempInfo);
      await queryClient.invalidateQueries({ queryKey: ["admin-mahasiswa"] });
    },
  });

  return (
    <>
      <ApplicantForm
        mode="create"
        onCancel={() => onSuccess()}
        onSubmit={async (formData) => { await createMutation.mutateAsync(formData); }}
        submitting={createMutation.isPending}
      />
      {createMutation.error && (
        <AlertNotice tone="error" message={createMutation.error.message} />
      )}
    </>
  );
}
