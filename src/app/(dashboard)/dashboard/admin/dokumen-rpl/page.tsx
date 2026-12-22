"use client";

import { useEffect, useState } from "react";
import { AlertNotice, PageHero } from "@/components/dashboard/UIComponents";
import { useFeedback } from "@/components/dashboard/FeedbackProvider";
import { IconDownload, IconPrinter } from "@/components/dashboard/DashboardIcons";
import Link from "next/link";

type DokumenListItem = {
  mahasiswaId: string;
  nama: string;
  username: string;
  periode: string;
  statusRpl: string;
  progressResultStatus: string;
  statusBundle: string;
  alasanBelumSiap: string;
};

export default function PusatDokumenRplPage() {
  const { toast } = useFeedback();
  const [data, setData] = useState<DokumenListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [filterBundle, setFilterBundle] = useState("");
  const [periods, setPeriods] = useState<any[]>([]);
  const [selectedPeriod, setSelectedPeriod] = useState("");

  useEffect(() => {
    const fetchPeriods = async () => {
      try {
        const res = await fetch("/api/admin/periode");
        if (res.ok) {
          const json = await res.json();
          setPeriods(json.data || []);
        }
      } catch (err) {
        console.error(err);
      }
    };
    fetchPeriods();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const url = new URL("/api/admin/dokumen-rpl", window.location.origin);
      if (search) url.searchParams.set("search", search);
      if (filterBundle) url.searchParams.set("statusBundle", filterBundle);
      if (selectedPeriod) url.searchParams.set("periodId", selectedPeriod);

      const res = await fetch(url.toString());
      if (!res.ok) throw new Error("Gagal mengambil data pusat dokumen");
      const json = await res.json();
      setData(json.data || []);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const delay = setTimeout(() => {
      fetchData();
    }, 400);
    return () => clearTimeout(delay);
  }, [search, filterBundle, selectedPeriod]);

  const totalMahasiswa = data.length;
  const siapBundle = data.filter((d) => d.statusBundle === "Siap Cetak").length;
  const belumSiap = data.filter((d) => d.statusBundle === "Belum Siap").length;
  const sudahCetak = data.filter((d) => d.statusBundle === "Sudah Dicetak").length;

  const summary = [
    { label: "Total Mahasiswa", value: totalMahasiswa, dot: "var(--md-on-surface-variant)" },
    { label: "Siap Bundle", value: siapBundle, dot: "var(--md-primary)" },
    { label: "Belum Siap", value: belumSiap, dot: "var(--md-error)" },
    { label: "Sudah Cetak", value: sudahCetak, dot: "var(--md-success)" },
  ];

  return (
    <div style={{ width: "100%", paddingBottom: 40 }}>
      <PageHero
        title="Pusat Dokumen RPL"
        subtitle="Kelola kesiapan, nomor dokumen, preview, dan cetak bundle dokumen akhir RPL."
        tone="primary"
      />

      {error && <AlertNotice tone="error" message={error} />}

      {/* Panel Aksi Kolektif & SIERRA */}
      <div className="md-card" style={{ padding: 20, marginBottom: 20, borderRadius: 14 }}>
        <h3 style={{ margin: "0 0 4px 0", fontSize: 15, fontWeight: 700, color: "var(--md-on-surface)" }}>
          Aksi Kolektif & Export SIERRA
        </h3>
        <p style={{ fontSize: 12.5, color: "var(--md-on-surface-variant)", margin: "0 0 14px 0" }}>
          Export data siap olah untuk kebutuhan pelaporan SIERRA.
        </p>
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap", alignItems: "flex-end" }}>
          <div style={{ flex: "1 1 220px", maxWidth: 320 }}>
            <label
              htmlFor="select-periode-dokumen"
              style={{ display: "block", fontSize: 12, fontWeight: 600, color: "var(--md-on-surface-variant)", marginBottom: 6 }}
            >
              Pilih Periode
            </label>
            <select
              id="select-periode-dokumen"
              value={selectedPeriod}
              onChange={(e) => setSelectedPeriod(e.target.value)}
              className="reksa-input"
            >
              <option value="">Semua Periode</option>
              {periods.map((p) => (
                <option key={p._id} value={p._id}>
                  {p.academicYear || p.tahunAkademik} - {p.semester} ({p.name || p.namaPeriode})
                </option>
              ))}
            </select>
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <a
              href={selectedPeriod ? `/api/admin/export-sierra/rekap-mahasiswa?periodId=${selectedPeriod}` : `/api/admin/export-sierra/rekap-mahasiswa`}
              target="_blank"
              rel="noreferrer"
              className="reksa-btn reksa-btn-secondary"
            >
              <IconDownload size={14} /> Rekap Mhs
            </a>
            <a
              href={selectedPeriod ? `/api/admin/export-sierra/detail-matkul?periodId=${selectedPeriod}` : `/api/admin/export-sierra/detail-matkul`}
              target="_blank"
              rel="noreferrer"
              className="reksa-btn reksa-btn-secondary"
            >
              <IconDownload size={14} /> Detail Matkul
            </a>
            <a
              href={selectedPeriod ? `/api/admin/export-sierra/penilai-penugasan?periodId=${selectedPeriod}` : `/api/admin/export-sierra/penilai-penugasan`}
              target="_blank"
              rel="noreferrer"
              className="reksa-btn reksa-btn-secondary"
            >
              <IconDownload size={14} /> Penugasan
            </a>
            <Link
              href={selectedPeriod ? `/dashboard/admin/dokumen-rpl/periode/${selectedPeriod}/bundle` : "#"}
              onClick={(e) => {
                if (!selectedPeriod) {
                  e.preventDefault();
                  toast.warning("Pilih periode terlebih dahulu sebelum mencetak bundle.");
                }
              }}
              className="reksa-btn reksa-btn-primary"
            >
              <IconPrinter size={14} /> Cetak Bundle Periode
            </Link>
          </div>
        </div>
      </div>

      {/* Cards Ringkasan */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5" style={{ marginBottom: 20 }}>
        {summary.map((s) => (
          <div
            key={s.label}
            className="md-card"
            style={{ padding: "16px 18px", borderRadius: 14, display: "flex", flexDirection: "column", gap: 8 }}
          >
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
              <span style={{ fontSize: 12.5, color: "var(--md-on-surface-variant)", fontWeight: 600 }}>
                {s.label}
              </span>
              <span style={{ width: 8, height: 8, borderRadius: "50%", background: s.dot }} />
            </div>
            <span
              style={{
                fontSize: 28,
                fontWeight: 800,
                color: "var(--md-on-surface)",
                fontVariantNumeric: "tabular-nums",
              }}
            >
              {s.value}
            </span>
          </div>
        ))}
      </div>

      {/* Filter */}
      <div className="md-card" style={{ padding: 16, marginBottom: 20, borderRadius: 14, display: "flex", gap: 14, flexWrap: "wrap", alignItems: "center" }}>
        <div style={{ flex: "1 1 250px" }}>
          <label
            htmlFor="cari-dokumen-mhs"
            style={{ display: "block", fontSize: 12, fontWeight: 600, color: "var(--md-on-surface-variant)", marginBottom: 6 }}
          >
            Cari Nama / NIM
          </label>
          <input
            id="cari-dokumen-mhs"
            type="text"
            placeholder="Ketik untuk mencari..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="reksa-input"
          />
        </div>
        <div style={{ flex: "1 1 200px", maxWidth: 280 }}>
          <label
            htmlFor="filter-status-bundle"
            style={{ display: "block", fontSize: 12, fontWeight: 600, color: "var(--md-on-surface-variant)", marginBottom: 6 }}
          >
            Status Bundle
          </label>
          <select
            id="filter-status-bundle"
            value={filterBundle}
            onChange={(e) => setFilterBundle(e.target.value)}
            className="reksa-input"
          >
            <option value="">Semua Status</option>
            <option value="Belum Siap">Belum Siap</option>
            <option value="Siap Cetak">Siap Cetak</option>
            <option value="Sudah Dicetak">Sudah Dicetak</option>
          </select>
        </div>
      </div>

      {/* Tabel */}
      <div className="md-card" style={{ overflow: "hidden", borderRadius: 14 }}>
        {loading && (
          <div style={{ padding: 40, textAlign: "center", color: "var(--md-on-surface-variant)" }}>
            Memuat daftar mahasiswa...
          </div>
        )}

        {!loading && data.length === 0 && (
          <div style={{ padding: 40, textAlign: "center", color: "var(--md-on-surface-variant)" }}>
            Tidak ada data mahasiswa yang cocok dengan filter.
          </div>
        )}

        {!loading && data.length > 0 && (
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left" }}>
              <thead>
                <tr style={{ background: "var(--md-surface-2)", borderBottom: "1px solid var(--md-outline-variant)" }}>
                  {["Mahasiswa", "Periode", "Status RPL", "Status Bundle", "Aksi"].map((h, i) => (
                    <th
                      key={h}
                      style={{
                        padding: "12px 18px",
                        fontSize: 11.5,
                        fontWeight: 700,
                        color: "var(--md-on-surface-variant)",
                        textTransform: "uppercase",
                        letterSpacing: "0.04em",
                        textAlign: i === 4 ? "right" : "left",
                      }}
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data.map((item) => (
                  <tr
                    key={item.mahasiswaId}
                    className="account-table-row"
                    style={{ borderBottom: "1px solid var(--md-outline-variant)" }}
                  >
                    <td style={{ padding: "14px 18px" }}>
                      <div style={{ fontWeight: 700, color: "var(--md-on-surface)", fontSize: 13.5 }}>{item.nama}</div>
                      <div style={{ fontSize: 12, color: "var(--md-on-surface-variant)", marginTop: 2 }}>{item.username}</div>
                    </td>
                    <td style={{ padding: "14px 18px", fontSize: 13, color: "var(--md-on-surface-variant)" }}>
                      {item.periode}
                    </td>
                    <td style={{ padding: "14px 18px" }}>
                      <span
                        style={{
                          display: "inline-block",
                          padding: "3px 9px",
                          borderRadius: 6,
                          fontSize: 11.5,
                          fontWeight: 600,
                          background: "var(--md-surface-2)",
                          color: "var(--md-on-surface-variant)",
                        }}
                      >
                        {item.statusRpl}
                      </span>
                    </td>
                    <td style={{ padding: "14px 18px" }}>
                      <span
                        style={{
                          display: "inline-block",
                          padding: "3px 9px",
                          borderRadius: 6,
                          fontSize: 11.5,
                          fontWeight: 700,
                          background:
                            item.statusBundle === "Siap Cetak"
                              ? "var(--md-primary-container)"
                              : item.statusBundle === "Sudah Dicetak"
                              ? "var(--md-success-container)"
                              : "var(--md-error-container)",
                          color:
                            item.statusBundle === "Siap Cetak"
                              ? "var(--md-on-primary-container)"
                              : item.statusBundle === "Sudah Dicetak"
                              ? "var(--md-success)"
                              : "var(--md-error)",
                        }}
                      >
                        {item.statusBundle}
                      </span>
                      {item.alasanBelumSiap && (
                        <div style={{ fontSize: 11.5, color: "var(--md-on-surface-variant)", marginTop: 4, maxWidth: 220 }}>
                          {item.alasanBelumSiap}
                        </div>
                      )}
                    </td>
                    <td style={{ padding: "14px 18px", textAlign: "right" }}>
                      <Link
                        href={`/dashboard/admin/dokumen-rpl/${item.mahasiswaId}`}
                        className="reksa-btn reksa-btn-primary"
                        style={{ minHeight: 34, padding: "0 12px", fontSize: 12.5 }}
                      >
                        Kelola Dokumen
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
