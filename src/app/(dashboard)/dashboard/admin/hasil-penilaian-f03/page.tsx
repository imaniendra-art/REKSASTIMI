"use client";

import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { PageHero } from "@/components/dashboard/UIComponents";
import { IconSearch } from "@/components/dashboard/DashboardIcons";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";

export default function AdminHasilPenilaianPage() {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [konfirmasiFilter, setKonfirmasiFilter] = useState("");
  const debouncedSearch = useDebouncedValue(search, 300);

  const { data = [], isLoading: loading } = useQuery({
    queryKey: ["admin_hasil_penilaian_f03", debouncedSearch, statusFilter, konfirmasiFilter],
    queryFn: async () => {
      const query = new URLSearchParams();
      if (debouncedSearch) query.append("search", debouncedSearch);
      if (statusFilter) query.append("statusPenilaian", statusFilter);
      if (konfirmasiFilter) query.append("statusKonfirmasi", konfirmasiFilter);

      const res = await fetch(`/api/admin/hasil-penilaian-f03?${query.toString()}`);
      if (!res.ok) throw new Error("Gagal mengambil data hasil penilaian");
      const json = await res.json();
      return (json.data || []) as any[];
    },
    placeholderData: (prev) => prev,
  });

  const stats = {
    total: data.length,
    belum: data.filter((d) => d.statusPenilaian === "Belum Dinilai").length,
    sebagian: data.filter((d) => d.statusPenilaian === "Sebagian").length,
    lengkap: data.filter((d) => d.statusPenilaian === "Lengkap").length,
    dikonfirmasi: data.filter((d) => d.statusKonfirmasi === "Dikonfirmasi").length,
  };

  const kpis = [
    { label: "Total Plotting", value: stats.total, dot: "var(--md-on-surface-variant)" },
    { label: "Belum Dinilai", value: stats.belum, dot: "var(--md-outline)" },
    { label: "Sebagian", value: stats.sebagian, dot: "var(--md-warning)" },
    { label: "Lengkap", value: stats.lengkap, dot: "var(--md-primary)" },
    { label: "Dikonfirmasi", value: stats.dikonfirmasi, dot: "var(--md-success)" },
  ];

  return (
    <div style={{ width: "100%" }}>
      <PageHero
        title="Monitoring Hasil Penilaian F03"
        subtitle="Pantau hasil penilaian F03 dari penilai dan lakukan konfirmasi sebelum tahap pleno / finalisasi."
      />

      <div className="grid grid-cols-2 md:grid-cols-5 gap-3.5" style={{ marginBottom: 20 }}>
        {kpis.map((k) => (
          <div
            key={k.label}
            className="md-card"
            style={{ padding: "14px 16px", borderRadius: 14, display: "flex", flexDirection: "column", gap: 6 }}
          >
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 6 }}>
              <span style={{ fontSize: 12, fontWeight: 600, color: "var(--md-on-surface-variant)" }}>{k.label}</span>
              <span style={{ width: 8, height: 8, borderRadius: "50%", background: k.dot }} />
            </div>
            <span style={{ fontSize: 24, fontWeight: 800, color: "var(--md-on-surface)", fontVariantNumeric: "tabular-nums" }}>
              {k.value}
            </span>
          </div>
        ))}
      </div>

      <div className="md-card" style={{ borderRadius: 14, overflow: "hidden" }}>
        <div
          style={{
            padding: 14,
            borderBottom: "1px solid var(--md-outline-variant)",
            background: "var(--md-surface-2)",
            display: "flex",
            flexWrap: "wrap",
            gap: 10,
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div style={{ position: "relative", flex: "1 1 240px", maxWidth: 320 }}>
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
              placeholder="Cari mahasiswa atau NIM..."
              className="reksa-input"
              style={{ paddingLeft: 34 }}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <select
              className="reksa-input"
              style={{ width: "auto", minWidth: 190 }}
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="">Semua Status Penilaian</option>
              <option value="Belum Dinilai">Belum Dinilai</option>
              <option value="Sebagian">Sebagian</option>
              <option value="Lengkap">Lengkap</option>
            </select>
            <select
              className="reksa-input"
              style={{ width: "auto", minWidth: 190 }}
              value={konfirmasiFilter}
              onChange={(e) => setKonfirmasiFilter(e.target.value)}
            >
              <option value="">Semua Status Konfirmasi</option>
              <option value="Belum Dikonfirmasi">Belum Dikonfirmasi</option>
              <option value="Dikonfirmasi">Dikonfirmasi</option>
              <option value="Dikembalikan">Dikembalikan</option>
            </select>
          </div>
        </div>

        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13, textAlign: "left", minWidth: 880 }}>
            <thead>
              <tr style={{ background: "var(--md-surface-1)", borderBottom: "1px solid var(--md-outline-variant)" }}>
                {["Mahasiswa", "Klaster", "Penilai", "Progress", "Status Konfirmasi", "Aksi"].map((h, i) => (
                  <th
                    key={h}
                    style={{
                      padding: "12px 18px",
                      fontSize: 11,
                      fontWeight: 700,
                      textTransform: "uppercase",
                      letterSpacing: "0.04em",
                      color: "var(--md-on-surface-variant)",
                      textAlign: i >= 3 ? "center" : "left",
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
                data.map((item, idx) => (
                  <tr
                    key={idx}
                    className="account-table-row"
                    style={{ borderBottom: "1px solid var(--md-outline-variant)" }}
                  >
                    <td style={{ padding: "14px 18px" }}>
                      <div style={{ fontWeight: 700, color: "var(--md-on-surface)" }}>{item.mahasiswaNama}</div>
                      <div style={{ fontSize: 12, color: "var(--md-on-surface-variant)" }}>{item.username}</div>
                    </td>
                    <td style={{ padding: "14px 18px", color: "var(--md-on-surface-variant)" }}>{item.klasterName}</td>
                    <td style={{ padding: "14px 18px", color: "var(--md-on-surface-variant)" }}>{item.penilaiNama}</td>
                    <td style={{ padding: "14px 18px" }}>
                      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 4 }}>
                        <div style={{ fontSize: 12, fontWeight: 600, color: "var(--md-on-surface-variant)", fontVariantNumeric: "tabular-nums" }}>
                          {item.totalSudahDinilai} / {item.totalMatkul} MK
                        </div>
                        <div style={{ width: 84, height: 6, background: "var(--md-surface-2)", borderRadius: 999, overflow: "hidden" }}>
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
                    <td style={{ padding: "14px 18px", textAlign: "center" }}>
                      {item.statusKonfirmasi === "Dikonfirmasi" ? (
                        <span style={{ padding: "3px 9px", borderRadius: 6, fontSize: 11, fontWeight: 700, background: "var(--md-success-container)", color: "var(--md-success)" }}>
                          Dikonfirmasi
                        </span>
                      ) : item.statusKonfirmasi === "Dikembalikan" ? (
                        <span style={{ padding: "3px 9px", borderRadius: 6, fontSize: 11, fontWeight: 700, background: "var(--md-error-container)", color: "var(--md-error)" }}>
                          Dikembalikan
                        </span>
                      ) : (
                        <span style={{ padding: "3px 9px", borderRadius: 6, fontSize: 11, fontWeight: 700, background: "var(--md-surface-2)", color: "var(--md-on-surface-variant)" }}>
                          Belum
                        </span>
                      )}
                    </td>
                    <td style={{ padding: "14px 18px", textAlign: "center" }}>
                      <Link
                        href={`/dashboard/admin/hasil-penilaian-f03/${item.plottingId}`}
                        className="reksa-btn reksa-btn-primary"
                        style={{ minHeight: 32, padding: "0 12px", fontSize: 12 }}
                      >
                        Detail & Konfirmasi
                      </Link>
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
