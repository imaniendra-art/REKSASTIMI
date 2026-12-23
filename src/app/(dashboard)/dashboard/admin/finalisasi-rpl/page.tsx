"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertNotice, PageHero } from "@/components/dashboard/UIComponents";
import { useFeedback } from "@/components/dashboard/FeedbackProvider";
import Link from "next/link";
import { CustomSelect, CustomInput } from "@/components/dashboard/CustomSelect";
import { IconFileText } from "@/components/dashboard/DashboardIcons";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";

type FinalisasiData = {
  _id: string;
  mahasiswa: { _id: string; name: string; username: string };
  periodId: string;
  totalSksDiakui: number;
  mahasiswaDecisionStatus: string;
  statusFinalisasi: string;
  plenoStatus: string;
  statusSanggahan: string | null;
  canFinalize: boolean;
};

export default function FinalisasiRplListPage() {
  const { toast, prompt } = useFeedback();
  const queryClient = useQueryClient();
  const [filterStatus, setFilterStatus] = useState("Semua");
  const [search, setSearch] = useState("");
  const [message, setMessage] = useState("");
  const debouncedSearch = useDebouncedValue(search, 300);

  const { data: dataList = [], isLoading: loading } = useQuery({
    queryKey: ["admin_finalisasi_rpl", filterStatus, debouncedSearch],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (filterStatus !== "Semua") params.append("mahasiswaDecisionStatus", filterStatus);
      if (debouncedSearch) params.append("search", debouncedSearch);

      const res = await fetch(`/api/admin/finalisasi-rpl?${params.toString()}`);
      if (!res.ok) throw new Error("Gagal mengambil data finalisasi RPL");
      const json = await res.json();
      return (json.data || []) as FinalisasiData[];
    },
    placeholderData: (prev) => prev,
  });

  const fetchData = () => queryClient.invalidateQueries({ queryKey: ["admin_finalisasi_rpl"] });

  const handleGenerateDraft = async () => {
    const mahasiswaId = await prompt({
      title: "Generate Draft Finalisasi",
      message: "Masukkan ID User Mahasiswa untuk membuat draf konversi secara manual.",
      placeholder: "Contoh: 6789abcd...",
      confirmLabel: "Buat Draft",
    });
    if (!mahasiswaId) return;

    try {
      const res = await fetch(`/api/admin/finalisasi-rpl/${mahasiswaId}/generate-draft`, { method: "POST" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message);
      setMessage("Draf berhasil dibuat.");
      toast.success("Draf finalisasi berhasil dibuat.");
      fetchData();
    } catch (e: any) {
      toast.error(e.message || "Gagal membuat draf.");
    }
  };

  const handleGenerateBa = async () => {
    try {
      const activePeriodReq = await fetch("/api/admin/periode");
      const pJson = await activePeriodReq.json();
      const activePeriod = pJson.data?.find((p: any) => p.isActive);
      if (!activePeriod) {
        toast.warning("Tidak ada periode aktif saat ini.");
        return;
      }

      const res = await fetch(`/api/admin/finalisasi-rpl/generate-ba-pleno`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ periodId: activePeriod._id }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message);
      setMessage(json.message);
      toast.success(json.message || "Draft BA Pleno berhasil dibuat.");
      fetchData();
    } catch (e: any) {
      toast.error(e.message || "Gagal membuat BA Pleno.");
    }
  };

  const handleGenerateSk = async () => {
    try {
      const activePeriodReq = await fetch("/api/admin/periode");
      const pJson = await activePeriodReq.json();
      const activePeriod = pJson.data?.find((p: any) => p.isActive);
      if (!activePeriod) {
        toast.warning("Tidak ada periode aktif saat ini.");
        return;
      }

      const res = await fetch(`/api/admin/finalisasi-rpl/generate-sk-hasil`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ periodId: activePeriod._id }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message);
      setMessage(json.message);
      toast.success(json.message || "Draft SK Hasil berhasil dibuat.");
      fetchData();
    } catch (e: any) {
      toast.error(e.message || "Gagal membuat SK Hasil.");
    }
  };

  return (
    <div style={{ width: "100%" }}>
      <PageHero
        title="Finalisasi Hasil RPL"
        subtitle="Manajemen draf konversi nilai, penanganan sanggahan, hingga pengesahan BA Pleno & SK Hasil RPL."
        tone="primary"
      />

      {message && <AlertNotice tone="success" message={message} />}

      <div style={{ display: "flex", gap: 10, marginBottom: 18, flexWrap: "wrap" }}>
        <button type="button" onClick={handleGenerateDraft} className="reksa-btn reksa-btn-secondary">
          + Generate Draft Manual
        </button>
        <button type="button" onClick={handleGenerateBa} className="reksa-btn reksa-btn-secondary">
          <IconFileText size={15} /> Generate BA Pleno (DRAFT)
        </button>
        <button type="button" onClick={handleGenerateSk} className="reksa-btn reksa-btn-primary">
          <IconFileText size={15} /> Generate SK Hasil (DRAFT)
        </button>
      </div>

      <div
        className="md-card"
        style={{
          padding: 12,
          marginBottom: 20,
          borderRadius: 14,
          display: "grid",
          gap: 10,
          gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 220px), 1fr))",
        }}
      >
        <CustomSelect
          label="Respon Mahasiswa"
          value={filterStatus}
          onChange={setFilterStatus}
          options={[
            { value: "Semua", label: "Semua Status" },
            { value: "BELUM_DIKIRIM", label: "Belum Dikirim" },
            { value: "MENUNGGU_RESPON", label: "Menunggu Respon" },
            { value: "DISANGGAH", label: "Disanggah" },
            { value: "DITERIMA", label: "Diterima" },
          ]}
        />
        <CustomInput
          label="Pencarian"
          value={search}
          onChange={setSearch}
          placeholder="Cari mahasiswa..."
        />
      </div>

      <div className="md-card" style={{ borderRadius: 14, overflow: "hidden" }}>
        {loading ? (
          <div style={{ padding: 36, textAlign: "center", color: "var(--md-on-surface-variant)" }}>
            Memuat data...
          </div>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 920 }}>
              <thead>
                <tr style={{ background: "var(--md-surface-2)", borderBottom: "1px solid var(--md-outline-variant)", textAlign: "left" }}>
                  {["Mahasiswa", "SKS Diakui", "Respon Mahasiswa", "Status Finalisasi", "Pleno", "Aksi"].map((h, i) => (
                    <th
                      key={h}
                      style={{
                        padding: "12px 16px",
                        fontSize: 11.5,
                        fontWeight: 700,
                        textTransform: "uppercase",
                        letterSpacing: "0.04em",
                        color: "var(--md-on-surface-variant)",
                        textAlign: i === 5 ? "right" : "left",
                      }}
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {dataList.map((item) => (
                  <tr
                    key={item._id}
                    className="account-table-row"
                    style={{ borderBottom: "1px solid var(--md-outline-variant)" }}
                  >
                    <td style={{ padding: "14px 16px" }}>
                      <div style={{ fontWeight: 700, color: "var(--md-on-surface)" }}>{item.mahasiswa.name}</div>
                      <div style={{ fontSize: 12, color: "var(--md-on-surface-variant)" }}>{item.mahasiswa.username}</div>
                    </td>
                    <td style={{ padding: "14px 16px", fontWeight: 700, color: "var(--md-on-surface)", fontVariantNumeric: "tabular-nums" }}>
                      {item.totalSksDiakui} SKS
                    </td>
                    <td style={{ padding: "14px 16px" }}>
                      <span
                        style={{
                          padding: "3px 8px",
                          borderRadius: 6,
                          fontSize: 11,
                          fontWeight: 700,
                          background:
                            item.mahasiswaDecisionStatus === "DITERIMA"
                              ? "var(--md-success-container)"
                              : item.mahasiswaDecisionStatus === "DISANGGAH"
                              ? "var(--md-error-container)"
                              : "var(--md-surface-2)",
                          color:
                            item.mahasiswaDecisionStatus === "DITERIMA"
                              ? "var(--md-success)"
                              : item.mahasiswaDecisionStatus === "DISANGGAH"
                              ? "var(--md-error)"
                              : "var(--md-on-surface-variant)",
                        }}
                      >
                        {item.mahasiswaDecisionStatus}
                      </span>
                      {item.statusSanggahan === "SUBMITTED" && (
                        <div style={{ fontSize: 11, color: "var(--md-error)", marginTop: 4, fontWeight: 700 }}>
                          Ada Sanggahan
                        </div>
                      )}
                    </td>
                    <td style={{ padding: "14px 16px" }}>
                      <span
                        style={{
                          padding: "3px 8px",
                          borderRadius: 6,
                          fontSize: 11,
                          fontWeight: 700,
                          background:
                            item.statusFinalisasi === "FINAL"
                              ? "var(--md-primary-container)"
                              : "var(--md-warning-container)",
                          color:
                            item.statusFinalisasi === "FINAL"
                              ? "var(--md-on-primary-container)"
                              : "var(--md-warning)",
                        }}
                      >
                        {item.statusFinalisasi}
                      </span>
                    </td>
                    <td style={{ padding: "14px 16px", fontSize: 12.5, fontWeight: 600, color: "var(--md-on-surface-variant)" }}>
                      {item.plenoStatus.replace("_", " ")}
                    </td>
                    <td style={{ padding: "14px 16px", textAlign: "right" }}>
                      <Link
                        href={`/dashboard/admin/finalisasi-rpl/${item._id}`}
                        className="reksa-btn reksa-btn-primary"
                        style={{ minHeight: 32, padding: "0 12px", fontSize: 12 }}
                      >
                        Detail & Aksi
                      </Link>
                    </td>
                  </tr>
                ))}
                {dataList.length === 0 && (
                  <tr>
                    <td colSpan={6} style={{ padding: 28, textAlign: "center", color: "var(--md-on-surface-variant)" }}>
                      Tidak ada draf finalisasi.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
