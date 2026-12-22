"use client";

import React, { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertNotice, PageHero } from "@/components/dashboard/UIComponents";
import { useFeedback } from "@/components/dashboard/FeedbackProvider";

type Period = {
  id: string;
  namaPeriode: string;
  semester: string;
  tahunAkademik: string;
  status: string;
  isActive: boolean;
  applicantCount: number;
};

function StatusBadge({ active }: { active: boolean }) {
  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        borderRadius: 6,
        padding: "3px 9px",
        background: active ? "var(--md-success-container)" : "var(--md-surface-2)",
        color: active ? "var(--md-success)" : "var(--md-on-surface-variant)",
        fontSize: 11,
        fontWeight: 700,
        textTransform: "uppercase",
      }}
    >
      {active ? "Aktif" : "Non-Aktif"}
    </span>
  );
}

export function PeriodeClient({ activePeriodName }: { activePeriodName: string }) {
  const queryClient = useQueryClient();
  const { toast, confirm } = useFeedback();
  const [showModal, setShowModal] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const [formData, setFormData] = useState({
    namaPeriode: "",
    semester: "",
    tahunAkademik: "",
  });

  const { data: periodsData, isLoading } = useQuery({
    queryKey: ["periods"],
    queryFn: async () => {
      const res = await fetch("/api/admin/periode");
      if (!res.ok) throw new Error("Failed to fetch periods");
      return res.json() as Promise<{ data: Period[] }>;
    },
  });

  const createMutation = useMutation({
    mutationFn: async (data: typeof formData) => {
      const res = await fetch("/api/admin/periode", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.message || "Gagal menambah periode");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["periods"] });
      setNotice({ type: "success", text: "Periode berhasil ditambahkan." });
      toast.success("Periode berhasil ditambahkan.");
      closeModal();
    },
    onError: (err) => setNotice({ type: "error", text: err.message }),
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<Period> }) => {
      const res = await fetch(`/api/admin/periode/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.message || "Gagal mengubah periode");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["periods"] });
      setNotice({ type: "success", text: "Periode berhasil diperbarui." });
      toast.success("Periode berhasil diperbarui.");
      closeModal();
    },
    onError: (err) => setNotice({ type: "error", text: err.message }),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/admin/periode/${id}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.message || "Gagal menghapus periode");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["periods"] });
      setNotice({ type: "success", text: "Periode berhasil dihapus." });
      toast.success("Periode berhasil dihapus.");
    },
    onError: (err) => setNotice({ type: "error", text: err.message }),
  });

  const periods = periodsData?.data || [];
  const openModal = (period?: Period) => {
    setNotice(null);
    if (period) {
      setEditId(period.id);
      setFormData({
        namaPeriode: period.namaPeriode,
        semester: period.semester || "",
        tahunAkademik: period.tahunAkademik || "",
      });
    } else {
      setEditId(null);
      setFormData({ namaPeriode: "", semester: "", tahunAkademik: "" });
    }
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditId(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editId) {
      updateMutation.mutate({ id: editId, data: formData });
    } else {
      createMutation.mutate(formData);
    }
  };

  const handleToggleActive = async (period: Period) => {
    const shouldActivate = !period.isActive;
    if (shouldActivate) {
      const ok = await confirm({
        title: "Aktifkan Periode?",
        message: `Aktifkan periode ${period.namaPeriode}? Periode lain akan otomatis dinonaktifkan.`,
        confirmLabel: "Aktifkan",
      });
      if (!ok) return;
    }
    updateMutation.mutate({ id: period.id, data: { isActive: shouldActivate } });
  };

  const handleDelete = async (period: Period) => {
    if (period.applicantCount > 0) {
      setNotice({
        type: "error",
        text: "Periode tidak dapat dihapus karena sudah memiliki pendaftar. Cukup nonaktifkan.",
      });
      return;
    }
    const ok = await confirm({
      title: "Hapus Periode?",
      message: `Yakin ingin menghapus periode ${period.namaPeriode}?`,
      confirmLabel: "Hapus",
      tone: "danger",
    });
    if (ok) {
      deleteMutation.mutate(period.id);
    }
  };

  return (
    <div style={{ width: "100%" }}>
      <PageHero
        badgeText="Periode Aktif"
        title={activePeriodName}
        subtitle="Atur batch pendaftaran RPL yang sedang aktif tanpa mengubah data mahasiswa yang sudah masuk."
        rightContent={
          <button
            className="reksa-btn reksa-btn-primary"
            onClick={() => openModal()}
            type="button"
          >
            + Tambah Periode
          </button>
        }
      />

      {notice && <AlertNotice tone={notice.type} message={notice.text} />}

      <div className="md-card" style={{ overflow: "hidden", borderRadius: 14 }}>
        <div
          style={{
            padding: "18px 20px",
            borderBottom: "1px solid var(--md-outline-variant)",
          }}
        >
          <h2 style={{ fontSize: 15.5, fontWeight: 700, color: "var(--md-on-surface)", margin: 0 }}>
            Daftar Periode
          </h2>
          <p style={{ margin: "3px 0 0 0", fontSize: 12.5, color: "var(--md-on-surface-variant)" }}>
            Kelola batch pembukaan pendaftaran dan semester akademik.
          </p>
        </div>

        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 880 }}>
            <thead>
              <tr style={{ background: "var(--md-surface-2)", borderBottom: "1px solid var(--md-outline-variant)" }}>
                {["Nama Periode", "Semester", "Tahun Akademik", "Pendaftar", "Status", "Aksi"].map((heading) => (
                  <th
                    key={heading}
                    style={{
                      padding: "12px 18px",
                      textAlign: heading === "Aksi" ? "right" : "left",
                      fontSize: 11.5,
                      textTransform: "uppercase",
                      color: "var(--md-on-surface-variant)",
                      letterSpacing: "0.04em",
                      fontWeight: 700,
                    }}
                  >
                    {heading}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan={6} style={{ padding: 32, textAlign: "center", color: "var(--md-on-surface-variant)" }}>
                    Memuat data periode...
                  </td>
                </tr>
              ) : periods.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ padding: 32, textAlign: "center", color: "var(--md-on-surface-variant)" }}>
                    Belum ada periode. Tambahkan periode untuk membuka batch pendaftaran.
                  </td>
                </tr>
              ) : (
                periods.map((period, index) => (
                  <tr
                    key={period.id}
                    className="account-table-row"
                    style={{ borderBottom: "1px solid var(--md-outline-variant)" }}
                  >
                    <td style={{ padding: "14px 18px" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                        <div
                          style={{
                            width: 32,
                            height: 32,
                            borderRadius: 8,
                            background: period.isActive ? "var(--md-success-container)" : "var(--md-surface-2)",
                            color: period.isActive ? "var(--md-success)" : "var(--md-on-surface-variant)",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            fontSize: 13,
                            fontWeight: 700,
                            flexShrink: 0,
                          }}
                        >
                          {index + 1}
                        </div>
                        <div style={{ minWidth: 0 }}>
                          <strong style={{ display: "block", color: "var(--md-on-surface)", fontSize: 13.5 }}>
                            {period.namaPeriode}
                          </strong>
                          <span style={{ display: "block", marginTop: 2, color: "var(--md-on-surface-variant)", fontSize: 12 }}>
                            {period.isActive ? "Sedang digunakan untuk pendaftaran" : "Tersimpan sebagai periode nonaktif"}
                          </span>
                        </div>
                      </div>
                    </td>
                    <td style={{ padding: "14px 18px", color: "var(--md-on-surface)", fontWeight: 600, fontSize: 13 }}>
                      {period.semester || "-"}
                    </td>
                    <td style={{ padding: "14px 18px", color: "var(--md-on-surface)", fontWeight: 600, fontSize: 13, fontVariantNumeric: "tabular-nums" }}>
                      {period.tahunAkademik || "-"}
                    </td>
                    <td style={{ padding: "14px 18px" }}>
                      <span
                        style={{
                          display: "inline-flex",
                          borderRadius: 6,
                          padding: "3px 9px",
                          background: "var(--md-info-container)",
                          color: "var(--md-info)",
                          fontSize: 11.5,
                          fontWeight: 700,
                          fontVariantNumeric: "tabular-nums",
                        }}
                      >
                        {period.applicantCount} Pendaftar
                      </span>
                    </td>
                    <td style={{ padding: "14px 18px" }}>
                      <StatusBadge active={period.isActive} />
                    </td>
                    <td style={{ padding: "14px 18px", textAlign: "right" }}>
                      <div style={{ display: "inline-flex", justifyContent: "flex-end", gap: 6, alignItems: "center" }}>
                        <button
                          type="button"
                          onClick={() => handleToggleActive(period)}
                          className="reksa-btn"
                          style={{
                            minHeight: 32,
                            padding: "0 11px",
                            fontSize: 12,
                            background: period.isActive ? "var(--md-warning-container)" : "var(--md-success-container)",
                            color: period.isActive ? "var(--md-warning)" : "var(--md-success)",
                          }}
                        >
                          {period.isActive ? "Nonaktifkan" : "Aktifkan"}
                        </button>
                        <button
                          type="button"
                          onClick={() => openModal(period)}
                          className="reksa-btn reksa-btn-secondary"
                          style={{ minHeight: 32, padding: "0 11px", fontSize: 12 }}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(period)}
                          disabled={period.applicantCount > 0}
                          title={
                            period.applicantCount > 0
                              ? "Tidak bisa dihapus karena sudah memiliki pendaftar"
                              : "Hapus periode"
                          }
                          className="reksa-btn reksa-btn-danger"
                          style={{ minHeight: 32, padding: "0 11px", fontSize: 12 }}
                        >
                          Hapus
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

      {showModal && (
        <div
          onClick={closeModal}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 1000,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            background: "rgba(4, 15, 34, 0.56)",
            backdropFilter: "blur(4px)",
            padding: 16,
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: "100%",
              maxWidth: 480,
              overflow: "hidden",
              background: "var(--md-surface-1)",
              border: "1px solid var(--md-outline-variant)",
              borderRadius: 16,
              boxShadow: "var(--md-shadow-3)",
            }}
          >
            <div
              style={{
                padding: "18px 22px",
                borderBottom: "1px solid var(--md-outline-variant)",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <div>
                <h3 style={{ fontSize: 16, fontWeight: 700, color: "var(--md-on-surface)", margin: 0 }}>
                  {editId ? "Edit Periode" : "Tambah Periode"}
                </h3>
                <p style={{ margin: "2px 0 0 0", fontSize: 12.5, color: "var(--md-on-surface-variant)" }}>
                  Isi nama batch, semester, dan tahun akademik.
                </p>
              </div>
              <button
                type="button"
                onClick={closeModal}
                className="reksa-btn reksa-btn-secondary"
                style={{ minHeight: 32, fontSize: 12 }}
              >
                Tutup
              </button>
            </div>

            <form onSubmit={handleSubmit} style={{ padding: 22 }}>
              <div style={{ display: "grid", gap: 14 }}>
                <label style={{ display: "grid", gap: 6, fontSize: 12.5, fontWeight: 600, color: "var(--md-on-surface-variant)" }}>
                  Nama Periode *
                  <input
                    type="text"
                    required
                    value={formData.namaPeriode}
                    onChange={(e) => setFormData({ ...formData, namaPeriode: e.target.value })}
                    className="reksa-input"
                    placeholder="Contoh: Batch 1 - 2026"
                  />
                </label>
                <label style={{ display: "grid", gap: 6, fontSize: 12.5, fontWeight: 600, color: "var(--md-on-surface-variant)" }}>
                  Semester
                  <input
                    type="text"
                    value={formData.semester}
                    onChange={(e) => setFormData({ ...formData, semester: e.target.value })}
                    className="reksa-input"
                    placeholder="Contoh: Ganjil / Genap"
                  />
                </label>
                <label style={{ display: "grid", gap: 6, fontSize: 12.5, fontWeight: 600, color: "var(--md-on-surface-variant)" }}>
                  Tahun Akademik
                  <input
                    type="text"
                    value={formData.tahunAkademik}
                    onChange={(e) => setFormData({ ...formData, tahunAkademik: e.target.value })}
                    className="reksa-input"
                    placeholder="Contoh: 2025/2026"
                  />
                </label>
              </div>

              <div style={{ marginTop: 20, display: "flex", justifyContent: "flex-end", gap: 10 }}>
                <button type="button" onClick={closeModal} className="reksa-btn reksa-btn-secondary">
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={createMutation.isPending || updateMutation.isPending}
                  className="reksa-btn reksa-btn-primary"
                >
                  {createMutation.isPending || updateMutation.isPending ? "Menyimpan..." : "Simpan"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
