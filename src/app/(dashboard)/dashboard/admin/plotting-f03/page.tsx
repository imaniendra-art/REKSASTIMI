"use client";

import { useState } from "react";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertNotice, PageHero } from "@/components/dashboard/UIComponents";
import { useFeedback } from "@/components/dashboard/FeedbackProvider";
import { CustomSelect, CustomInput } from "@/components/dashboard/CustomSelect";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";

type PlottingData = {
  plottingId: string | null;
  mahasiswaId: string;
  mahasiswaNama: string;
  username: string;
  klasterId: string;
  klasterName: string;
  assessmentStatus: string;
  certificateNumber: string | null;
  f03Status: "Belum Diisi" | "Sebagian" | "Lengkap";
  plottingStatus: "Belum Diplotting" | "Sudah Diplotting";
  penilaiId: string | null;
  penilaiNama: string;
};

type KlasterData = {
  id: string;
  nama: string;
};

type PenilaiData = {
  _id: string;
  name: string;
  username: string;
  jenisPenilai?: string;
};

export default function PlottingF03Page() {
  const { toast, confirm } = useFeedback();
  const queryClient = useQueryClient();
  const [message, setMessage] = useState("");

  const [filterKlasterId, setFilterKlasterId] = useState("");
  const [filterStatusPlotting, setFilterStatusPlotting] = useState("Semua");
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search, 300);

  const [showModal, setShowModal] = useState<PlottingData | null>(null);
  const [availablePenilai, setAvailablePenilai] = useState<PenilaiData[]>([]);
  const [loadingPenilai, setLoadingPenilai] = useState(false);
  const [loadingAuto, setLoadingAuto] = useState(false);
  const [autoResult, setAutoResult] = useState<any>(null);

  const { data: klasterList = [] } = useQuery({
    queryKey: ["akademik_klaster_list"],
    queryFn: async () => {
      const res = await fetch("/api/akademik/klaster");
      if (!res.ok) throw new Error("Gagal mengambil klaster");
      const json = await res.json();
      return (json || []) as KlasterData[];
    },
    staleTime: 5 * 60_000,
  });

  const {
    data: plottingResponse,
    isLoading: loading,
    error: queryError,
  } = useQuery({
    queryKey: ["admin_plotting_f03", filterKlasterId, filterStatusPlotting, debouncedSearch],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (filterKlasterId) params.append("klasterId", filterKlasterId);
      if (filterStatusPlotting !== "Semua") params.append("statusPlotting", filterStatusPlotting);
      if (debouncedSearch) params.append("search", debouncedSearch);

      const res = await fetch(`/api/admin/plotting-f03?${params.toString()}`);
      if (!res.ok) throw new Error("Gagal mengambil data plotting");
      return res.json() as Promise<{ data?: PlottingData[]; isSkFinal?: boolean }>;
    },
    placeholderData: (prev) => prev,
  });

  const dataList = plottingResponse?.data || [];
  const isSkFinal = plottingResponse?.isSkFinal || false;
  const error = queryError instanceof Error ? queryError.message : "";
  const fetchData = () => queryClient.invalidateQueries({ queryKey: ["admin_plotting_f03"] });

  const showSuccess = (msg: string) => {
    setMessage(msg);
    toast.success(msg);
    setTimeout(() => setMessage(""), 5000);
    fetchData();
  };

  const openPlottingModal = async (item: PlottingData) => {
    setShowModal(item);
    setAvailablePenilai([]);
    setLoadingPenilai(true);
    try {
      const res = await fetch(`/api/admin/plotting-f03/penilai?klasterId=${item.klasterId}&mahasiswaId=${item.mahasiswaId}`);
      if (!res.ok) throw new Error("Gagal load penilai");
      const json = await res.json();
      setAvailablePenilai(json.data || []);
    } catch (err) {
      console.error(err);
      toast.error("Gagal memuat daftar penilai sesuai klaster.");
    } finally {
      setLoadingPenilai(false);
    }
  };

  const handlePlottingSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!showModal) return;

    const formData = new FormData(e.currentTarget);
    const penilaiId = formData.get("penilaiId");
    const catatanAdmin = formData.get("catatanAdmin");

    if (!penilaiId) {
      toast.warning("Pilih penilai terlebih dahulu.");
      return;
    }

    try {
      const res = await fetch("/api/admin/plotting-f03", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mahasiswaId: showModal.mahasiswaId,
          klasterId: showModal.klasterId,
          penilaiId,
          catatanAdmin,
        }),
      });

      const json = await res.json();
      if (!res.ok) throw new Error(json.message || "Gagal menyimpan plotting");

      setShowModal(null);
      showSuccess(json.message || "Plotting berhasil disimpan.");
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const handleAutoPlotting = async () => {
    const ok = await confirm({
      title: "Jalankan Plotting Otomatis?",
      message: "Sistem akan membagi rata mahasiswa yang belum diplotting ke penilai sesuai bidang ilmunya.",
      confirmLabel: "Plotting Otomatis",
    });
    if (!ok) return;

    try {
      setLoadingAuto(true);
      const res = await fetch("/api/admin/plotting-f03/auto-plot", { method: "POST" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message || "Gagal auto plotting");

      setAutoResult(json.data);
      fetchData();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setLoadingAuto(false);
    }
  };

  const modalOverlayStyle: React.CSSProperties = {
    position: "fixed",
    inset: 0,
    zIndex: 9999,
    background: "rgba(4, 15, 34, 0.56)",
    backdropFilter: "blur(4px)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    padding: 16,
  };

  const modalContentStyle: React.CSSProperties = {
    width: "100%",
    maxWidth: 500,
    background: "var(--md-surface-1)",
    border: "1px solid var(--md-outline-variant)",
    borderRadius: 16,
    padding: 24,
    maxHeight: "90vh",
    overflowY: "auto",
    color: "var(--md-on-surface)",
    boxShadow: "var(--md-shadow-3)",
  };

  return (
    <div style={{ width: "100%" }}>
      <PageHero
        title="Plotting F03 Mahasiswa"
        subtitle="Tugaskan mahasiswa yang telah mengisi F03 kepada penilai sesuai klaster kompetensi."
        tone="warning"
      />

      {message && <AlertNotice tone="success" message={message} />}
      {error && <AlertNotice tone="error" message={error} />}

      {!isSkFinal && !loading && (
        <AlertNotice
          tone="error"
          title="Plotting Terkunci — Finalisasi SK Terlebih Dahulu"
          message={
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 12 }}>
              <span>
                <strong>SK Tim Pengelola RPL</strong> dan <strong>SK Keahlian Penilai</strong> periode aktif wajib
                dibuat dan berstatus <strong>Final</strong> sebelum plotting penilai dapat dilakukan.
              </span>
              <Link
                href="/dashboard/admin/sk-generator"
                className="reksa-btn reksa-btn-primary"
                style={{ whiteSpace: "nowrap", flexShrink: 0 }}
              >
                Buka SK Generator →
              </Link>
            </div>
          }
        />
      )}

      {/* Plotting Bar */}
      <div style={{ marginBottom: 18, display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
        <button
          type="button"
          onClick={handleAutoPlotting}
          disabled={!isSkFinal || loadingAuto}
          className="reksa-btn reksa-btn-primary"
        >
          {loadingAuto ? "Memproses..." : "Plotting Otomatis"}
        </button>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <span
            style={{
              fontSize: 12,
              fontWeight: 700,
              padding: "6px 10px",
              background: isSkFinal ? "var(--md-success-container)" : "var(--md-error-container)",
              color: isSkFinal ? "var(--md-success)" : "var(--md-error)",
              borderRadius: 6,
            }}
          >
            SK Periode: {isSkFinal ? "Final" : "Belum Final"}
          </span>
          <span
            style={{
              fontSize: 12,
              fontWeight: 700,
              padding: "6px 10px",
              background: "var(--md-surface-2)",
              color: "var(--md-on-surface-variant)",
              borderRadius: 6,
            }}
          >
            Menunggu Plotting: {dataList.filter((d) => d.plottingStatus === "Belum Diplotting").length}
          </span>
        </div>
      </div>

      {/* Filters */}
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
          label="Klaster"
          value={filterKlasterId}
          onChange={setFilterKlasterId}
          options={[
            { value: "", label: "Semua Klaster" },
            ...klasterList.map((k) => ({ value: k.id, label: k.nama })),
          ]}
        />

        <CustomSelect
          label="Status Plotting"
          value={filterStatusPlotting}
          onChange={setFilterStatusPlotting}
          options={[
            { value: "Semua", label: "Semua Status Plotting" },
            { value: "Belum Diplotting", label: "Belum Diplotting" },
            { value: "Sudah Diplotting", label: "Sudah Diplotting" },
          ]}
        />

        <CustomInput
          label="Pencarian"
          value={search}
          onChange={setSearch}
          placeholder="Cari nama atau NIM mahasiswa..."
        />
      </div>

      <div className="md-card" style={{ borderRadius: 14, overflow: "hidden" }}>
        {loading ? (
          <div style={{ padding: 36, textAlign: "center", color: "var(--md-on-surface-variant)" }}>
            Memuat data plotting...
          </div>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 960 }}>
              <thead>
                <tr style={{ background: "var(--md-surface-2)", borderBottom: "1px solid var(--md-outline-variant)", textAlign: "left" }}>
                  {["Mahasiswa", "Klaster", "Status Tes", "Status F03", "Status Plotting", "Penilai Saat Ini", "Aksi"].map((h, i) => (
                    <th
                      key={h}
                      style={{
                        padding: "12px 16px",
                        fontSize: 11.5,
                        fontWeight: 700,
                        textTransform: "uppercase",
                        letterSpacing: "0.04em",
                        color: "var(--md-on-surface-variant)",
                        textAlign: i === 6 ? "right" : "left",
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
                    key={`${item.mahasiswaId}-${item.klasterId}`}
                    className="account-table-row"
                    style={{ borderBottom: "1px solid var(--md-outline-variant)" }}
                  >
                    <td style={{ padding: "14px 16px" }}>
                      <div style={{ fontWeight: 700, fontSize: 13.5, color: "var(--md-on-surface)" }}>{item.mahasiswaNama}</div>
                      <div style={{ fontSize: 12, color: "var(--md-on-surface-variant)" }}>{item.username}</div>
                    </td>
                    <td style={{ padding: "14px 16px", fontWeight: 600, fontSize: 13, color: "var(--md-on-surface)" }}>
                      {item.klasterName}
                    </td>
                    <td style={{ padding: "14px 16px" }}>
                      <span
                        style={{
                          padding: "3px 8px",
                          background: item.assessmentStatus === "Completed" ? "var(--md-success-container)" : "var(--md-surface-2)",
                          color: item.assessmentStatus === "Completed" ? "var(--md-success)" : "var(--md-on-surface-variant)",
                          borderRadius: 6,
                          fontSize: 11,
                          fontWeight: 700,
                        }}
                      >
                        {item.assessmentStatus === "Completed" ? "Selesai (LMS)" : "Belum Diikuti"}
                      </span>
                    </td>
                    <td style={{ padding: "14px 16px" }}>
                      <span
                        style={{
                          padding: "3px 8px",
                          background:
                            item.f03Status === "Lengkap"
                              ? "var(--md-success-container)"
                              : item.f03Status === "Sebagian"
                              ? "var(--md-warning-container)"
                              : "var(--md-surface-2)",
                          color:
                            item.f03Status === "Lengkap"
                              ? "var(--md-success)"
                              : item.f03Status === "Sebagian"
                              ? "var(--md-warning)"
                              : "var(--md-on-surface-variant)",
                          borderRadius: 6,
                          fontSize: 11,
                          fontWeight: 700,
                        }}
                      >
                        {item.f03Status}
                      </span>
                    </td>
                    <td style={{ padding: "14px 16px" }}>
                      <span
                        style={{
                          padding: "3px 8px",
                          background:
                            item.plottingStatus === "Sudah Diplotting"
                              ? "var(--md-primary-container)"
                              : "var(--md-error-container)",
                          color:
                            item.plottingStatus === "Sudah Diplotting"
                              ? "var(--md-on-primary-container)"
                              : "var(--md-error)",
                          borderRadius: 6,
                          fontSize: 11,
                          fontWeight: 700,
                        }}
                      >
                        {item.plottingStatus}
                      </span>
                    </td>
                    <td
                      style={{
                        padding: "14px 16px",
                        fontWeight: 600,
                        fontSize: 13,
                        color: item.penilaiId ? "var(--md-on-surface)" : "var(--md-on-surface-variant)",
                      }}
                    >
                      {item.penilaiNama}
                    </td>
                    <td style={{ padding: "14px 16px", textAlign: "right" }}>
                      <button
                        type="button"
                        onClick={() => openPlottingModal(item)}
                        disabled={!isSkFinal}
                        className={item.plottingStatus === "Sudah Diplotting" ? "reksa-btn reksa-btn-secondary" : "reksa-btn reksa-btn-primary"}
                        style={{ minHeight: 32, padding: "0 12px", fontSize: 12 }}
                      >
                        {item.plottingStatus === "Sudah Diplotting" ? "Ubah Penilai" : "Plotting Penilai"}
                      </button>
                    </td>
                  </tr>
                ))}
                {dataList.length === 0 && (
                  <tr>
                    <td colSpan={7} style={{ padding: 28, textAlign: "center", color: "var(--md-on-surface-variant)" }}>
                      Tidak ada data mahasiswa yang siap diplotting sesuai filter.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal Plotting */}
      {showModal && (
        <div style={modalOverlayStyle} onClick={() => setShowModal(null)}>
          <div style={modalContentStyle} onClick={(e) => e.stopPropagation()}>
            <h3 style={{ fontSize: 17, fontWeight: 700, marginBottom: 10 }}>Plotting Penilai</h3>
            <div
              style={{
                padding: 12,
                background: "var(--md-surface-2)",
                border: "1px solid var(--md-outline-variant)",
                borderRadius: 10,
                marginBottom: 16,
                fontSize: 13,
                color: "var(--md-on-surface-variant)",
              }}
            >
              <p style={{ margin: "0 0 4px 0" }}>
                <strong style={{ color: "var(--md-on-surface)" }}>Mahasiswa:</strong> {showModal.mahasiswaNama} ({showModal.username})
              </p>
              <p style={{ margin: 0 }}>
                <strong style={{ color: "var(--md-on-surface)" }}>Klaster:</strong> {showModal.klasterName}
              </p>
            </div>

            {!isSkFinal && (
              <div
                style={{
                  padding: "10px 12px",
                  background: "var(--md-warning-container)",
                  color: "var(--md-warning)",
                  borderRadius: 8,
                  fontSize: 12,
                  fontWeight: 600,
                  marginBottom: 14,
                }}
              >
                Catatan: SK Tim Pengelola / SK Keahlian Penilai belum FINAL. Selesaikan di SK Generator sebelum menerbitkan SK Penugasan atau BA Pleno.
              </div>
            )}

            <form onSubmit={handlePlottingSubmit} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <div>
                <label style={{ display: "block", fontSize: 12.5, fontWeight: 600, marginBottom: 6, color: "var(--md-on-surface-variant)" }}>
                  Pilih Penilai
                </label>
                {loadingPenilai ? (
                  <p style={{ fontSize: 13, color: "var(--md-on-surface-variant)" }}>Memuat penilai...</p>
                ) : availablePenilai.length > 0 ? (
                  <select name="penilaiId" required className="reksa-input" defaultValue={showModal.penilaiId || ""}>
                    <option value="" disabled>Pilih Penilai Sesuai Klaster</option>
                    {availablePenilai.map((p) => (
                      <option key={p._id} value={p._id}>
                        {p.jenisPenilai ? `${p.name} · ${p.jenisPenilai}` : p.name}
                      </option>
                    ))}
                  </select>
                ) : (
                  <p style={{ fontSize: 13, color: "var(--md-error)", fontWeight: 600 }}>
                    Belum ada penilai yang dimapping pada klaster ini. Silakan atur di Manajemen Penilai terlebih dahulu.
                  </p>
                )}
              </div>

              <div>
                <label style={{ display: "block", fontSize: 12.5, fontWeight: 600, marginBottom: 6, color: "var(--md-on-surface-variant)" }}>
                  Catatan Admin (Opsional)
                </label>
                <textarea name="catatanAdmin" rows={3} className="reksa-input" style={{ resize: "none" }} placeholder="Catatan internal..." />
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 6 }}>
                <button type="button" onClick={() => setShowModal(null)} className="reksa-btn reksa-btn-secondary">
                  Batal
                </button>
                <button type="submit" disabled={availablePenilai.length === 0} className="reksa-btn reksa-btn-primary">
                  Simpan Plotting
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Auto Result Modal */}
      {autoResult && (
        <div style={modalOverlayStyle} onClick={() => setAutoResult(null)}>
          <div style={modalContentStyle} onClick={(e) => e.stopPropagation()}>
            <h3 style={{ fontSize: 17, fontWeight: 700, marginBottom: 10 }}>Hasil Plotting Otomatis</h3>
            <ul style={{ fontSize: 13.5, marginBottom: 16, lineHeight: 1.7, paddingLeft: 18, color: "var(--md-on-surface)" }}>
              <li><strong>Total Data:</strong> {autoResult.totalCandidate} klaster</li>
              <li><strong>Berhasil Ditugaskan:</strong> {autoResult.totalAssigned} klaster</li>
              <li><strong>Belum Terplotting:</strong> {autoResult.totalSkipped} klaster</li>
            </ul>

            {autoResult.skippedDetails.length > 0 && (
              <div
                style={{
                  background: "var(--md-error-container)",
                  padding: 12,
                  borderRadius: 10,
                  maxHeight: 200,
                  overflowY: "auto",
                  fontSize: 12.5,
                  marginBottom: 16,
                  color: "var(--md-error)",
                }}
              >
                <p style={{ fontWeight: 700, margin: "0 0 6px 0" }}>Daftar yang Belum Terplotting:</p>
                <ul style={{ margin: 0, paddingLeft: 16 }}>
                  {autoResult.skippedDetails.map((s: any, idx: number) => (
                    <li key={idx}>Klaster {s.klasterId} - {s.reason}</li>
                  ))}
                </ul>
              </div>
            )}

            <button type="button" onClick={() => setAutoResult(null)} className="reksa-btn reksa-btn-primary" style={{ width: "100%" }}>
              Tutup Laporan
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
