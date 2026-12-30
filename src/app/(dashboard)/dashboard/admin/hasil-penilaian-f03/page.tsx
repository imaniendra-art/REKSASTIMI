"use client";

import React, { useState, useTransition } from "react";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { PageHero } from "@/components/dashboard/UIComponents";
import { IconSearch } from "@/components/dashboard/DashboardIcons";
import { useFeedback } from "@/components/dashboard/FeedbackProvider";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { switchToPenilaiAction } from "./actions";

type FilterOption = { id: string; nama: string };

export default function AdminHasilPenilaianPage() {
  const { toast } = useFeedback();
  const [search, setSearch] = useState("");
  const [klasterFilter, setKlasterFilter] = useState("");
  const [penilaiFilter, setPenilaiFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [konfirmasiFilter, setKonfirmasiFilter] = useState("");
  const [switchingId, setSwitchingId] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const debouncedSearch = useDebouncedValue(search, 300);

  const handleEnterAsPenilai = (plottingId: string) => {
    setSwitchingId(plottingId);
    startTransition(async () => {
      const res = await switchToPenilaiAction(plottingId);
      if (res?.error) {
        toast.error(res.error);
        setSwitchingId(null);
      }
    });
  };

  const { data: response, isLoading: loading } = useQuery({
    queryKey: [
      "admin_hasil_penilaian_f03",
      debouncedSearch,
      klasterFilter,
      penilaiFilter,
      statusFilter,
      konfirmasiFilter,
    ],
    queryFn: async () => {
      const query = new URLSearchParams();
      if (debouncedSearch) query.append("search", debouncedSearch);
      if (klasterFilter) query.append("klasterId", klasterFilter);
      if (penilaiFilter) query.append("penilaiId", penilaiFilter);
      if (statusFilter) query.append("statusPenilaian", statusFilter);
      if (konfirmasiFilter) query.append("statusKonfirmasi", konfirmasiFilter);

      const res = await fetch(`/api/admin/hasil-penilaian-f03?${query.toString()}`);
      if (!res.ok) throw new Error("Gagal mengambil data hasil penilaian");
      return res.json() as Promise<{
        data?: any[];
        filters?: { klasters?: FilterOption[]; penilais?: FilterOption[] };
      }>;
    },
    placeholderData: (prev) => prev,
    staleTime: 0,
    refetchOnMount: "always",
    refetchOnWindowFocus: true,
  });

  const data = response?.data || [];
  const klasterOptions = response?.filters?.klasters || [];
  const penilaiOptions = response?.filters?.penilais || [];

  const hasActiveFilter = Boolean(
    search || klasterFilter || penilaiFilter || statusFilter || konfirmasiFilter
  );

  const resetFilters = () => {
    setSearch("");
    setKlasterFilter("");
    setPenilaiFilter("");
    setStatusFilter("");
    setKonfirmasiFilter("");
  };

  const stats = {
    total: data.length,
    belum: data.filter((d) => d.statusPenilaian === "Belum Dinilai").length,
    sebagian: data.filter((d) => d.statusPenilaian === "Sebagian").length,
    lengkap: data.filter((d) => d.statusPenilaian === "Lengkap").length,
    dikonfirmasi: data.filter((d) => d.statusKonfirmasi === "Dikonfirmasi").length,
  };

  const kpis = [
    {
      label: "Total Plotting",
      value: stats.total,
      dot: "var(--md-on-surface-variant)",
      active: !statusFilter && !konfirmasiFilter,
      onClick: () => {
        setStatusFilter("");
        setKonfirmasiFilter("");
      },
    },
    {
      label: "Belum Dinilai",
      value: stats.belum,
      dot: "var(--md-outline)",
      active: statusFilter === "Belum Dinilai",
      onClick: () => {
        setKonfirmasiFilter("");
        setStatusFilter(statusFilter === "Belum Dinilai" ? "" : "Belum Dinilai");
      },
    },
    {
      label: "Sebagian",
      value: stats.sebagian,
      dot: "var(--md-warning)",
      active: statusFilter === "Sebagian",
      onClick: () => {
        setKonfirmasiFilter("");
        setStatusFilter(statusFilter === "Sebagian" ? "" : "Sebagian");
      },
    },
    {
      label: "Lengkap",
      value: stats.lengkap,
      dot: "var(--md-primary)",
      active: statusFilter === "Lengkap",
      onClick: () => {
        setKonfirmasiFilter("");
        setStatusFilter(statusFilter === "Lengkap" ? "" : "Lengkap");
      },
    },
    {
      label: "Dikonfirmasi",
      value: stats.dikonfirmasi,
      dot: "var(--md-success)",
      active: konfirmasiFilter === "Dikonfirmasi",
      onClick: () => {
        setStatusFilter("");
        setKonfirmasiFilter(konfirmasiFilter === "Dikonfirmasi" ? "" : "Dikonfirmasi");
      },
    },
  ];

  return (
    <div style={{ width: "100%" }}>
      <PageHero
        title="Monitoring Hasil Penilaian F03"
        subtitle="Pantau hasil penilaian F03 dari penilai dan lakukan konfirmasi sebelum tahap pleno / finalisasi."
      />

      <div className="grid grid-cols-2 md:grid-cols-5 gap-3.5" style={{ marginBottom: 20 }}>
        {kpis.map((k) => (
          <button
            type="button"
            key={k.label}
            onClick={k.onClick}
            className="md-card"
            style={{
              padding: "14px 16px",
              borderRadius: 14,
              display: "flex",
              flexDirection: "column",
              gap: 6,
              textAlign: "left",
              cursor: "pointer",
              border: k.active && k.label !== "Total Plotting" ? "1.5px solid var(--md-primary)" : undefined,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 6, width: "100%" }}>
              <span style={{ fontSize: 12, fontWeight: 600, color: "var(--md-on-surface-variant)" }}>{k.label}</span>
              <span style={{ width: 8, height: 8, borderRadius: "50%", background: k.dot }} />
            </div>
            <span style={{ fontSize: 24, fontWeight: 800, color: "var(--md-on-surface)", fontVariantNumeric: "tabular-nums" }}>
              {k.value}
            </span>
          </button>
        ))}
      </div>

      <div className="md-card" style={{ borderRadius: 14, overflow: "hidden" }}>
        <div
          className="flex flex-col lg:flex-row lg:items-center gap-2"
          style={{
            padding: 12,
            borderBottom: "1px solid var(--md-outline-variant)",
            background: "var(--md-surface-2)",
          }}
        >
          <div style={{ position: "relative", flex: "1.35 1 190px", minWidth: 0 }}>
            <span
              style={{
                position: "absolute",
                left: 11,
                top: "50%",
                transform: "translateY(-50%)",
                color: "var(--md-on-surface-variant)",
                display: "flex",
                pointerEvents: "none",
              }}
            >
              <IconSearch size={15} />
            </span>
            <input
              type="text"
              placeholder="Cari nama / NIM / penilai..."
              className="reksa-input"
              style={{ paddingLeft: 34, width: "100%", fontSize: 12.5 }}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <select
            className="reksa-input"
            style={{ flex: "1 1 140px", minWidth: 0, fontSize: 12.5 }}
            value={klasterFilter}
            onChange={(e) => setKlasterFilter(e.target.value)}
          >
            <option value="">Semua Klaster</option>
            {klasterOptions.map((k) => (
              <option key={k.id} value={k.id}>
                {k.nama}
              </option>
            ))}
          </select>

          <select
            className="reksa-input"
            style={{ flex: "1 1 130px", minWidth: 0, fontSize: 12.5 }}
            value={penilaiFilter}
            onChange={(e) => setPenilaiFilter(e.target.value)}
          >
            <option value="">Semua Penilai</option>
            {penilaiOptions.map((p) => (
              <option key={p.id} value={p.id}>
                {p.nama}
              </option>
            ))}
          </select>

          <select
            className="reksa-input"
            style={{ flex: "1 1 145px", minWidth: 0, fontSize: 12.5 }}
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="">Status Penilaian</option>
            <option value="Belum Dinilai">Belum Dinilai</option>
            <option value="Sebagian">Sebagian</option>
            <option value="Lengkap">Lengkap</option>
          </select>

          <select
            className="reksa-input"
            style={{ flex: "1 1 150px", minWidth: 0, fontSize: 12.5 }}
            value={konfirmasiFilter}
            onChange={(e) => setKonfirmasiFilter(e.target.value)}
          >
            <option value="">Status Konfirmasi</option>
            <option value="Belum Dikonfirmasi">Belum Dikonfirmasi</option>
            <option value="Dikonfirmasi">Dikonfirmasi</option>
            <option value="Dikembalikan">Dikembalikan</option>
          </select>

          {hasActiveFilter && (
            <button
              type="button"
              onClick={resetFilters}
              className="reksa-btn reksa-btn-secondary"
              style={{ minHeight: 38, padding: "0 12px", fontSize: 12, whiteSpace: "nowrap", flexShrink: 0 }}
            >
              Reset
            </button>
          )}
        </div>

        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12.5, textAlign: "left", minWidth: 740 }}>
            <thead>
              <tr style={{ background: "var(--md-surface-1)", borderBottom: "1px solid var(--md-outline-variant)" }}>
                {["Mahasiswa", "Klaster", "Penilai", "Progress", "Status", "Aksi"].map((h, i) => (
                  <th
                    key={h}
                    style={{
                      padding: "11px 12px",
                      fontSize: 11,
                      fontWeight: 700,
                      textTransform: "uppercase",
                      letterSpacing: "0.04em",
                      color: "var(--md-on-surface-variant)",
                      textAlign: i >= 3 ? "center" : "left",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={6} style={{ padding: 40, textAlign: "center", color: "var(--md-on-surface-variant)" }}>
                    Memuat data...
                  </td>
                </tr>
              ) : data.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ padding: 40, textAlign: "center", color: "var(--md-on-surface-variant)" }}>
                    Tidak ada data hasil penilaian yang sesuai.
                  </td>
                </tr>
              ) : (
                data.map((item) => (
                  <tr
                    key={item.plottingId}
                    className="account-table-row"
                    style={{ borderBottom: "1px solid var(--md-outline-variant)" }}
                  >
                    <td style={{ padding: "12px 12px" }}>
                      <div style={{ fontWeight: 700, color: "var(--md-on-surface)", lineHeight: 1.3 }}>{item.mahasiswaNama}</div>
                      <div style={{ fontSize: 11.5, color: "var(--md-on-surface-variant)" }}>{item.username}</div>
                    </td>
                    <td style={{ padding: "12px 12px", color: "var(--md-on-surface-variant)", lineHeight: 1.35 }}>{item.klasterName}</td>
                    <td style={{ padding: "12px 12px", color: "var(--md-on-surface-variant)", lineHeight: 1.35 }}>{item.penilaiNama}</td>
                    <td style={{ padding: "12px 10px" }}>
                      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 4 }}>
                        <div style={{ fontSize: 11.5, fontWeight: 600, color: "var(--md-on-surface-variant)", fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" }}>
                          {item.totalSudahDinilai} / {item.totalMatkul} MK
                        </div>
                        <div style={{ width: 76, height: 6, background: "var(--md-surface-2)", borderRadius: 999, overflow: "hidden" }}>
                          <div
                            style={{
                              height: "100%",
                              width: `${item.progressPenilaian}%`,
                              background: item.progressPenilaian === 100 ? "var(--md-success)" : "var(--md-primary)",
                            }}
                          />
                        </div>
                        <span
                          style={{
                            fontSize: 10.5,
                            padding: "2px 8px",
                            borderRadius: 6,
                            fontWeight: 700,
                            whiteSpace: "nowrap",
                            background:
                              item.statusPenilaian === "Lengkap"
                                ? "var(--md-success-container)"
                                : item.statusPenilaian === "Sebagian"
                                ? "var(--md-warning-container)"
                                : "var(--md-surface-2)",
                            color:
                              item.statusPenilaian === "Lengkap"
                                ? "var(--md-success)"
                                : item.statusPenilaian === "Sebagian"
                                ? "var(--md-warning)"
                                : "var(--md-on-surface-variant)",
                          }}
                        >
                          {item.statusPenilaian}
                        </span>
                      </div>
                    </td>
                    <td style={{ padding: "12px 10px", textAlign: "center", whiteSpace: "nowrap" }}>
                      {item.statusKonfirmasi === "Dikonfirmasi" ? (
                        <span style={{ padding: "3px 8px", borderRadius: 6, fontSize: 11, fontWeight: 700, background: "var(--md-success-container)", color: "var(--md-success)" }}>
                          Dikonfirmasi
                        </span>
                      ) : item.statusKonfirmasi === "Dikembalikan" ? (
                        <span style={{ padding: "3px 8px", borderRadius: 6, fontSize: 11, fontWeight: 700, background: "var(--md-error-container)", color: "var(--md-error)" }}>
                          Dikembalikan
                        </span>
                      ) : (
                        <span style={{ padding: "3px 8px", borderRadius: 6, fontSize: 11, fontWeight: 700, background: "var(--md-surface-2)", color: "var(--md-on-surface-variant)" }}>
                          Belum
                        </span>
                      )}
                    </td>
                    <td style={{ padding: "12px 12px", textAlign: "center", whiteSpace: "nowrap" }}>
                      <div style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 6, flexWrap: "nowrap" }}>
                        <Link
                          href={`/dashboard/admin/hasil-penilaian-f03/${item.plottingId}`}
                          className="reksa-btn reksa-btn-primary"
                          style={{ minHeight: 30, padding: "0 10px", fontSize: 11.5, whiteSpace: "nowrap" }}
                        >
                          Detail
                        </Link>
                        <button
                          type="button"
                          onClick={() => handleEnterAsPenilai(item.plottingId)}
                          disabled={isPending}
                          className="reksa-btn reksa-btn-secondary"
                          style={{ minHeight: 30, padding: "0 10px", fontSize: 11.5, whiteSpace: "nowrap" }}
                          title={
                            item.statusKonfirmasi === "Dikonfirmasi"
                              ? `Beralih ke akun ${item.penilaiNama} untuk memperbaiki nilai yang sudah dikonfirmasi`
                              : `Beralih ke akun ${item.penilaiNama} untuk membantu menilai`
                          }
                        >
                          {switchingId === item.plottingId
                            ? "Masuk..."
                            : item.statusKonfirmasi === "Dikonfirmasi"
                            ? "Perbaiki Nilai"
                            : "Masuk Penilai"}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
