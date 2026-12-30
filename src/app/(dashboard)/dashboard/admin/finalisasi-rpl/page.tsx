"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertNotice, PageHero } from "@/components/dashboard/UIComponents";
import { useFeedback } from "@/components/dashboard/FeedbackProvider";
import { CustomSelect, CustomInput } from "@/components/dashboard/CustomSelect";
import { IconCheckCircle, IconFileText } from "@/components/dashboard/DashboardIcons";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";

type FinalisasiData = {
  _id: string;
  mahasiswa: { _id: string; name: string; username: string };
  periodId: string;
  totalSksTransfer?: number;
  totalSksPerolehan?: number;
  totalSksDiakui: number;
  mahasiswaDecisionStatus: string;
  statusFinalisasi: string;
  plenoStatus: string;
  statusSanggahan: string | null;
  canFinalize: boolean;
};

type ReadyStudent = {
  userId: string;
  name: string;
  username: string;
  concentration: string;
  confirmedKlasterCount: number;
};

const DECISION_LABELS: Record<string, string> = {
  BELUM_DIKIRIM: "Belum Dikirim",
  MENUNGGU_RESPON: "Menunggu Respon",
  DISANGGAH: "Disanggah",
  SANGGAHAN_SELESAI: "Sanggahan Selesai",
  DITERIMA: "Diterima",
};

export default function FinalisasiRplListPage() {
  const router = useRouter();
  const { toast, prompt } = useFeedback();
  const queryClient = useQueryClient();
  const [filterStatus, setFilterStatus] = useState("Semua");
  const [search, setSearch] = useState("");
  const [creatingId, setCreatingId] = useState<string | null>(null);
  const debouncedSearch = useDebouncedValue(search, 300);

  const { data: response, isLoading: loading } = useQuery({
    queryKey: ["admin_finalisasi_rpl", filterStatus, debouncedSearch],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (filterStatus !== "Semua") params.append("mahasiswaDecisionStatus", filterStatus);
      if (debouncedSearch) params.append("search", debouncedSearch);

      const res = await fetch(`/api/admin/finalisasi-rpl?${params.toString()}`);
      if (!res.ok) throw new Error("Gagal mengambil data finalisasi RPL");
      return res.json() as Promise<{ data?: FinalisasiData[]; readyStudents?: ReadyStudent[] }>;
    },
    placeholderData: (prev) => prev,
    staleTime: 0,
    refetchOnMount: "always",
    refetchOnWindowFocus: true,
  });

  const dataList = response?.data || [];
  const readyStudents = response?.readyStudents || [];

  const refreshAll = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["admin_finalisasi_rpl"] }),
      queryClient.invalidateQueries({ queryKey: ["admin_notifications"] }),
    ]);
  };

  const handleCreateDraftForStudent = async (userId: string) => {
    setCreatingId(userId);
    try {
      const res = await fetch(`/api/admin/finalisasi-rpl/${userId}/generate-draft`, { method: "POST" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message);
      toast.success("Draf konversi berhasil dibuat.");
      await refreshAll();
      if (json.data?._id) {
        router.push(`/dashboard/admin/finalisasi-rpl/${json.data._id}`);
      }
    } catch (e: any) {
      toast.error(e.message || "Gagal membuat draf.");
    } finally {
      setCreatingId(null);
    }
  };

  const handleGenerateDraftManual = async () => {
    const mahasiswaId = await prompt({
      title: "Generate Draft Manual",
      message: "Masukkan ID User Mahasiswa untuk membuat draf konversi secara manual.",
      placeholder: "Contoh: 6789abcd...",
      confirmLabel: "Buat Draft",
    });
    if (!mahasiswaId) return;
    await handleCreateDraftForStudent(mahasiswaId.trim());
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
      toast.success(json.message || "Draft BA Pleno berhasil dibuat.");
      await refreshAll();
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
      toast.success(json.message || "Draft SK Hasil berhasil dibuat.");
      await refreshAll();
    } catch (e: any) {
      toast.error(e.message || "Gagal membuat SK Hasil.");
    }
  };

  return (
    <div style={{ width: "100%" }}>
      <PageHero
        title="Finalisasi Hasil RPL"
        subtitle="Buat draf konversi SKS, kirim untuk konfirmasi mahasiswa, tangani sanggahan, lalu kunci hasil untuk BA Pleno & SK Hasil RPL."
        tone="primary"
      />

      {readyStudents.length > 0 && (
        <div
          className="md-card"
          style={{
            padding: 18,
            marginBottom: 20,
            borderRadius: 14,
            border: "1px solid color-mix(in srgb, var(--md-primary) 38%, transparent)",
            background: "color-mix(in srgb, var(--md-primary-container) 45%, var(--md-surface-1))",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
            <IconCheckCircle size={17} style={{ color: "var(--md-primary)" }} />
            <h2 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: "var(--md-on-surface)" }}>
              Mahasiswa Siap Dibuatkan Draf Konversi ({readyStudents.length})
            </h2>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: 10 }}>
            {readyStudents.map((s) => (
              <div
                key={s.userId}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 12,
                  padding: "12px 14px",
                  borderRadius: 12,
                  background: "var(--md-surface-1)",
                  border: "1px solid var(--md-outline-variant)",
                }}
              >
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontWeight: 700, fontSize: 13.5, color: "var(--md-on-surface)" }}>{s.name}</div>
                  <div style={{ fontSize: 12, color: "var(--md-on-surface-variant)" }}>
                    {s.username} · {s.concentration} · {s.confirmedKlasterCount} klaster
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleCreateDraftForStudent(s.userId)}
                  disabled={creatingId === s.userId}
                  className="reksa-btn reksa-btn-primary"
                  style={{ minHeight: 34, padding: "0 14px", fontSize: 12, whiteSpace: "nowrap", flexShrink: 0 }}
                >
                  {creatingId === s.userId ? "Membuat..." : "Buat Draf"}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {dataList.some((d) => d.statusSanggahan === "SUBMITTED") && (
        <AlertNotice
          tone="error"
          title="Ada Sanggahan Aktif dari Mahasiswa"
          message="Buka baris berlabel Disanggah untuk meninjau alasan mahasiswa dan mengirimkan keputusan admin."
        />
      )}

      <div style={{ display: "flex", gap: 10, marginBottom: 18, flexWrap: "wrap" }}>
        <button type="button" onClick={handleGenerateDraftManual} className="reksa-btn reksa-btn-secondary">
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
            { value: "SANGGAHAN_SELESAI", label: "Sanggahan Selesai" },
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
        {loading && dataList.length === 0 ? (
          <div style={{ padding: 36, textAlign: "center", color: "var(--md-on-surface-variant)" }}>
            Memuat data...
          </div>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 820 }}>
              <thead>
                <tr style={{ background: "var(--md-surface-2)", borderBottom: "1px solid var(--md-outline-variant)", textAlign: "left" }}>
                  {["Mahasiswa", "SKS Diakui", "Respon Mahasiswa", "Status Finalisasi", "Pleno", "Aksi"].map((h, i) => (
                    <th
                      key={h}
                      style={{
                        padding: "12px 14px",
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
                    <td style={{ padding: "14px" }}>
                      <div style={{ fontWeight: 700, color: "var(--md-on-surface)" }}>{item.mahasiswa.name}</div>
                      <div style={{ fontSize: 12, color: "var(--md-on-surface-variant)" }}>{item.mahasiswa.username}</div>
                    </td>
                    <td style={{ padding: "14px", fontWeight: 700, color: "var(--md-on-surface)", fontVariantNumeric: "tabular-nums" }}>
                      {item.totalSksDiakui} SKS
                    </td>
                    <td style={{ padding: "14px" }}>
                      <span
                        style={{
                          padding: "3px 8px",
                          borderRadius: 6,
                          fontSize: 11,
                          fontWeight: 700,
                          whiteSpace: "nowrap",
                          background:
                            item.mahasiswaDecisionStatus === "DITERIMA"
                              ? "var(--md-success-container)"
                              : item.mahasiswaDecisionStatus === "DISANGGAH"
                              ? "var(--md-error-container)"
                              : item.mahasiswaDecisionStatus === "SANGGAHAN_SELESAI" || item.mahasiswaDecisionStatus === "MENUNGGU_RESPON"
                              ? "var(--md-primary-container)"
                              : "var(--md-surface-2)",
                          color:
                            item.mahasiswaDecisionStatus === "DITERIMA"
                              ? "var(--md-success)"
                              : item.mahasiswaDecisionStatus === "DISANGGAH"
                              ? "var(--md-error)"
                              : item.mahasiswaDecisionStatus === "SANGGAHAN_SELESAI" || item.mahasiswaDecisionStatus === "MENUNGGU_RESPON"
                              ? "var(--md-primary)"
                              : "var(--md-on-surface-variant)",
                        }}
                      >
                        {DECISION_LABELS[item.mahasiswaDecisionStatus] || item.mahasiswaDecisionStatus}
                      </span>
                      {item.statusSanggahan === "SUBMITTED" && (
                        <div style={{ fontSize: 11, color: "var(--md-error)", marginTop: 4, fontWeight: 700 }}>
                          Perlu Ditinjau
                        </div>
                      )}
                    </td>
                    <td style={{ padding: "14px" }}>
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
                    <td style={{ padding: "14px", fontSize: 12.5, fontWeight: 600, color: "var(--md-on-surface-variant)" }}>
                      {item.plenoStatus.replace("_", " ")}
                    </td>
                    <td style={{ padding: "14px", textAlign: "right" }}>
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
                      Belum ada draf finalisasi. Klik <strong>Buat Draf</strong> pada daftar mahasiswa siap di atas.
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
