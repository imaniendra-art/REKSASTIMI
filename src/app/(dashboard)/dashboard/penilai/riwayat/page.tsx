"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { AlertNotice, PageHero } from "@/components/dashboard/UIComponents";
import { IconChevronLeft, IconSearch } from "@/components/dashboard/DashboardIcons";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";

type HistoryItem = {
  plottingId: string;
  mahasiswaNama: string;
  username: string;
  klasterId: string;
  klasterName: string;
  evaluationProgress: string;
  statusKonfirmasi: "Belum Dikonfirmasi" | "Dikonfirmasi" | "Dikembalikan";
  catatanAdmin: string | null;
  confirmedAt: string | null;
  totalMatkul: number;
  totalSudahDinilai: number;
  assignedAt: string;
};

type HistoryResponse = {
  data?: HistoryItem[];
  filters?: { klasters?: { id: string; nama: string }[] };
  summary?: {
    selesai: number;
    dikonfirmasi: number;
    perluRevisi: number;
  };
};

const badgeForKonfirmasi = (status: string): React.CSSProperties => {
  if (status === "Dikonfirmasi") {
    return {
      background: "var(--md-success-container)",
      color: "var(--md-success)",
      border: "1px solid color-mix(in srgb, var(--md-success) 28%, transparent)",
    };
  }
  if (status === "Dikembalikan") {
    return {
      background: "var(--md-error-container)",
      color: "var(--md-error)",
      border: "1px solid color-mix(in srgb, var(--md-error) 28%, transparent)",
    };
  }
  return {
    background: "var(--md-warning-container)",
    color: "var(--md-warning)",
    border: "1px solid color-mix(in srgb, var(--md-warning) 28%, transparent)",
  };
};

export default function PenilaiRiwayatPage() {
  const [search, setSearch] = useState("");
  const [klasterFilter, setKlasterFilter] = useState("");
  const [konfirmasiFilter, setKonfirmasiFilter] = useState("Semua");
  const debouncedSearch = useDebouncedValue(search, 300);

  const {
    data: response,
    isLoading: loading,
    error: queryError,
  } = useQuery({
    queryKey: ["penilai_riwayat", klasterFilter, konfirmasiFilter, debouncedSearch],
    queryFn: async () => {
      const params = new URLSearchParams({ mode: "history" });
      if (klasterFilter) params.append("klasterId", klasterFilter);
      if (konfirmasiFilter !== "Semua") params.append("statusKonfirmasi", konfirmasiFilter);
      if (debouncedSearch) params.append("search", debouncedSearch);

      const res = await fetch(`/api/penilai/dashboard?${params.toString()}`);
      if (!res.ok) throw new Error("Gagal mengambil riwayat penilaian.");
      return res.json() as Promise<HistoryResponse>;
    },
    placeholderData: (prev) => prev,
  });

  const dataList = response?.data || [];
  const klasterOptions = response?.filters?.klasters || [];
  const summary = response?.summary || { selesai: 0, dikonfirmasi: 0, perluRevisi: 0 };
  const error = queryError instanceof Error ? queryError.message : "";

  const hasActiveFilter = Boolean(search || klasterFilter || konfirmasiFilter !== "Semua");

  const kpis = [
    {
      label: "Selesai Dinilai",
      value: summary.selesai,
      dot: "var(--md-primary)",
      active: konfirmasiFilter === "Semua",
      onClick: () => setKonfirmasiFilter("Semua"),
    },
    {
      label: "Dikonfirmasi Admin",
      value: summary.dikonfirmasi,
      dot: "var(--md-success)",
      active: konfirmasiFilter === "Dikonfirmasi",
      onClick: () => setKonfirmasiFilter(konfirmasiFilter === "Dikonfirmasi" ? "Semua" : "Dikonfirmasi"),
    },
    {
      label: "Perlu Revisi",
      value: summary.perluRevisi,
      dot: "var(--md-error)",
      active: konfirmasiFilter === "Dikembalikan",
      onClick: () => setKonfirmasiFilter(konfirmasiFilter === "Dikembalikan" ? "Semua" : "Dikembalikan"),
    },
  ];

  return (
    <div style={{ width: "100%" }}>
      <PageHero
        title="Riwayat Penilaian F03"
        subtitle="Arsip penilaian portofolio yang telah selesai Anda evaluasi, dikonfirmasi admin, atau dikembalikan untuk revisi."
        tone="primary"
        rightContent={
          <Link
            href="/dashboard/penilai"
            className="reksa-btn reksa-btn-secondary"
            style={{ minHeight: 36, padding: "0 14px", fontSize: 12.5, textDecoration: "none", display: "inline-flex", alignItems: "center", gap: 6 }}
          >
            <IconChevronLeft size={14} />
            <span>Kembali ke Dashboard</span>
          </Link>
        }
      />

      {error && <AlertNotice tone="error" title="Gagal Memuat Riwayat" message={error} />}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5" style={{ marginBottom: 20 }}>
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
              border: k.active && k.label !== "Selesai Dinilai" ? "1.5px solid var(--md-primary)" : undefined,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", width: "100%" }}>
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
          <div style={{ position: "relative", flex: "1.4 1 200px", minWidth: 0 }}>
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
              placeholder="Cari mahasiswa, NIM, klaster..."
              className="reksa-input"
              style={{ paddingLeft: 34, width: "100%", fontSize: 12.5 }}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <select
            className="reksa-input"
            style={{ flex: "1 1 170px", minWidth: 0, fontSize: 12.5 }}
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
            style={{ flex: "1 1 170px", minWidth: 0, fontSize: 12.5 }}
            value={konfirmasiFilter}
            onChange={(e) => setKonfirmasiFilter(e.target.value)}
          >
            <option value="Semua">Semua Status Konfirmasi</option>
            <option value="Belum Dikonfirmasi">Menunggu Konfirmasi</option>
            <option value="Dikonfirmasi">Dikonfirmasi</option>
            <option value="Dikembalikan">Dikembalikan (Revisi)</option>
          </select>

          {hasActiveFilter && (
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setKlasterFilter("");
                setKonfirmasiFilter("Semua");
              }}
              className="reksa-btn reksa-btn-secondary"
              style={{ minHeight: 38, padding: "0 12px", fontSize: 12, whiteSpace: "nowrap", flexShrink: 0 }}
            >
              Reset
            </button>
          )}
        </div>

        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 820, textAlign: "left", fontSize: 13 }}>
            <thead>
              <tr
                style={{
                  background: "var(--md-surface-1)",
                  borderBottom: "1px solid var(--md-outline-variant)",
                  fontSize: 11.5,
                  textTransform: "uppercase",
                  color: "var(--md-on-surface-variant)",
                  letterSpacing: "0.03em",
                }}
              >
                <th style={{ padding: "12px 16px" }}>Mahasiswa</th>
                <th style={{ padding: "12px 16px" }}>Klaster</th>
                <th style={{ padding: "12px 16px" }}>Progress</th>
                <th style={{ padding: "12px 16px" }}>Status Konfirmasi</th>
                <th style={{ padding: "12px 16px" }}>Tgl Konfirmasi / Revisi</th>
                <th style={{ padding: "12px 16px", textAlign: "right" }}>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {loading && dataList.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ padding: 28, textAlign: "center", color: "var(--md-on-surface-variant)" }}>
                    Memuat riwayat penilaian...
                  </td>
                </tr>
              ) : dataList.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ padding: 28, textAlign: "center", color: "var(--md-on-surface-variant)" }}>
                    Belum ada riwayat penilaian yang selesai, dikonfirmasi, atau dikembalikan.
                  </td>
                </tr>
              ) : (
                dataList.map((item) => {
                  const isRevisi = item.statusKonfirmasi === "Dikembalikan";
                  return (
                    <tr key={item.plottingId} style={{ borderBottom: "1px solid var(--md-outline-variant)" }}>
                      <td style={{ padding: "14px 16px" }}>
                        <div style={{ fontWeight: 700, color: "var(--md-on-surface)" }}>{item.mahasiswaNama}</div>
                        <div style={{ fontSize: 12, color: "var(--md-on-surface-variant)" }}>{item.username}</div>
                      </td>
                      <td style={{ padding: "14px 16px", fontWeight: 600, color: "var(--md-on-surface)" }}>
                        {item.klasterName}
                      </td>
                      <td style={{ padding: "14px 16px", fontVariantNumeric: "tabular-nums", color: "var(--md-on-surface-variant)", fontWeight: 700 }}>
                        {item.totalSudahDinilai}/{item.totalMatkul} matkul
                      </td>
                      <td style={{ padding: "14px 16px" }}>
                        <div style={{ display: "flex", flexDirection: "column", gap: 4, alignItems: "flex-start" }}>
                          <span
                            style={{
                              ...badgeForKonfirmasi(item.statusKonfirmasi),
                              display: "inline-block",
                              padding: "3px 9px",
                              borderRadius: 6,
                              fontSize: 11.5,
                              fontWeight: 700,
                              whiteSpace: "nowrap",
                            }}
                          >
                            {item.statusKonfirmasi}
                          </span>
                          {isRevisi && item.catatanAdmin && (
                            <span style={{ fontSize: 11, color: "var(--md-error)", maxWidth: 240 }}>
                              {item.catatanAdmin}
                            </span>
                          )}
                        </div>
                      </td>
                      <td style={{ padding: "14px 16px", fontSize: 12.5, color: "var(--md-on-surface-variant)", whiteSpace: "nowrap" }}>
                        {item.confirmedAt ? new Date(item.confirmedAt).toLocaleDateString("id-ID") : "-"}
                      </td>
                      <td style={{ padding: "14px 16px", textAlign: "right", whiteSpace: "nowrap" }}>
                        <Link
                          href={`/dashboard/penilai/f03/${item.plottingId}`}
                          className={`reksa-btn ${isRevisi ? "reksa-btn-danger" : "reksa-btn-secondary"}`}
                          style={{ minHeight: 34, padding: "0 14px", fontSize: 12.5, textDecoration: "none", display: "inline-flex", alignItems: "center" }}
                        >
                          {isRevisi ? "Revisi Nilai" : "Lihat Detail"}
                        </Link>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
