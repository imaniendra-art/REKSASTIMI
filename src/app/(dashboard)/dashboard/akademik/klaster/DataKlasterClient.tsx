"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { PageHero } from "@/components/dashboard/UIComponents";
import { useFeedback } from "@/components/dashboard/FeedbackProvider";
import { IconClose } from "@/components/dashboard/DashboardIcons";

type Klaster = {
  id: string;
  nama: string;
  jmlMatkul: number;
  totalSks: number;
};

export default function DataKlasterClient({ initialData }: { initialData: Klaster[] }) {
  const router = useRouter();
  const { toast, confirm } = useFeedback();
  const [data, setData] = useState<Klaster[]>(initialData);

  useEffect(() => {
    setData(initialData);
  }, [initialData]);

  // Modals state
  const [isTambahOpen, setIsTambahOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  
  // Form state
  const [namaKlaster, setNamaKlaster] = useState("");
  const [editId, setEditId] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  // Action: Tambah
  const handleTambah = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!namaKlaster.trim()) return;
    
    setIsSaving(true);
    try {
      const res = await fetch("/api/akademik/klaster", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ namaKlaster }),
      });
      if (res.ok) {
        setNamaKlaster("");
        setIsTambahOpen(false);
        toast.success("Klaster baru berhasil ditambahkan.");
        router.refresh();
      } else {
        const error = await res.json();
        toast.error(error.error || "Gagal menambah klaster.");
      }
    } catch {
      toast.error("Terjadi kesalahan sistem.");
    }
    setIsSaving(false);
  };

  // Action: Edit
  const openEdit = (id: string, nama: string) => {
    setEditId(id);
    setNamaKlaster(nama);
    setIsEditOpen(true);
  };

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editId || !namaKlaster.trim()) return;

    setIsSaving(true);
    try {
      const res = await fetch(`/api/akademik/klaster/${editId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ namaKlaster }),
      });
      if (res.ok) {
        setIsEditOpen(false);
        toast.success("Nama klaster berhasil diperbarui.");
        router.refresh();
      } else {
        const error = await res.json();
        toast.error(error.error || "Gagal mengedit klaster.");
      }
    } catch {
      toast.error("Terjadi kesalahan sistem.");
    }
    setIsSaving(false);
  };

  // Action: Delete
  const handleDelete = async (id: string, nama: string) => {
    const ok = await confirm({
      title: "Hapus Klaster?",
      message: `Klaster "${nama}" akan dihapus dan seluruh mata kuliah di dalamnya dilepas dari klaster ini.`,
      confirmLabel: "Hapus",
      tone: "danger",
    });
    if (!ok) return;

    try {
      const res = await fetch(`/api/akademik/klaster/${id}`, { method: "DELETE" });
      if (res.ok) {
        setData((prev) => prev.filter((k) => k.id !== id));
        toast.success("Klaster berhasil dihapus.");
        router.refresh();
      } else {
        toast.error("Gagal menghapus klaster.");
      }
    } catch {
      toast.error("Terjadi kesalahan sistem.");
    }
  };

  return (
    <div>
      <PageHero
        badgeIcon="KLST"
        title="Klaster Rumpun Ilmu"
        subtitle="Pengelompokan Matkul Untuk Pemetaan Kompetensi"
        tone="info"
        rightContent={
          <button
            type="button"
            className="reksa-btn reksa-btn-primary"
            onClick={() => {
              setNamaKlaster("");
              setIsTambahOpen(true);
            }}
          >
            + Tambah Klaster
          </button>
        }
      />

      {/* Table */}
      <div className="md-card" style={{ overflow: "hidden", padding: 0, marginTop: 20 }}>
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", minWidth: 720, borderCollapse: "collapse" }}>
            <thead>
              <tr style={{ background: "var(--md-surface-2)", borderBottom: "1px solid var(--md-outline-variant)" }}>
                {["No", "Nama Klaster / Rumpun", "Jumlah Matkul", "Total SKS", "Aksi"].map((h, i) => (
                  <th
                    key={h}
                    style={{
                      padding: "10px 14px",
                      fontSize: 11,
                      fontWeight: 700,
                      color: "var(--md-on-surface-variant)",
                      textTransform: "uppercase",
                      letterSpacing: "0.05em",
                      textAlign: [0, 2, 3, 4].includes(i) ? "center" : "left",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.length === 0 ? (
                <tr>
                  <td colSpan={5} style={{ padding: "32px 16px", textAlign: "center" }}>
                    <div
                      style={{
                        width: 44,
                        height: 44,
                        margin: "0 auto 10px",
                        borderRadius: 12,
                        background: "var(--md-primary-container)",
                        color: "var(--md-primary)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontSize: 12,
                        fontWeight: 800,
                      }}
                    >
                      KLST
                    </div>
                    <p style={{ fontSize: 14, color: "var(--md-on-surface)", fontWeight: 700, margin: "0 0 4px 0" }}>
                      Belum Ada Klaster
                    </p>
                    <p style={{ fontSize: 13, color: "var(--md-on-surface-variant)", margin: 0 }}>
                      Kelompokkan mata kuliah ke dalam rumpun ilmu untuk mempermudah asesmen.
                    </p>
                  </td>
                </tr>
              ) : (
                data.map((k, idx) => (
                  <tr
                    key={k.id}
                    style={{
                      borderBottom: idx === data.length - 1 ? "none" : "1px solid var(--md-outline-variant)",
                    }}
                  >
                    <td style={{ padding: "11px 14px", textAlign: "center" }}>
                      <span style={{ color: "var(--md-on-surface-variant)", fontSize: 13, fontWeight: 600, fontVariantNumeric: "tabular-nums" }}>
                        {idx + 1}
                      </span>
                    </td>
                    <td style={{ padding: "11px 14px" }}>
                      <div style={{ fontWeight: 600, fontSize: 13.5, color: "var(--md-on-surface)", lineHeight: 1.4 }}>{k.nama}</div>
                    </td>
                    <td style={{ padding: "11px 14px", textAlign: "center" }}>
                      <span style={tagStyle}>{k.jmlMatkul} Matkul</span>
                    </td>
                    <td style={{ padding: "11px 14px", textAlign: "center" }}>
                      <span style={sksTagStyle}>{k.totalSks} SKS</span>
                    </td>
                    <td style={{ padding: "11px 14px", textAlign: "center" }}>
                      <div style={{ display: "flex", justifyContent: "center", gap: 6 }}>
                        <Link
                          href={`/dashboard/akademik/klaster/${k.id}`}
                          className="reksa-btn reksa-btn-primary"
                          style={{ height: 30, minHeight: 30, padding: "0 12px", fontSize: 12, textDecoration: "none" }}
                        >
                          Atur
                        </Link>
                        <button
                          type="button"
                          onClick={() => openEdit(k.id, k.nama)}
                          className="reksa-btn reksa-btn-secondary"
                          style={{ height: 30, minHeight: 30, padding: "0 12px", fontSize: 12 }}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(k.id, k.nama)}
                          className="reksa-btn reksa-btn-danger-outline"
                          style={{ height: 30, minHeight: 30, padding: "0 12px", fontSize: 12 }}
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

      {/* Modal Tambah */}
      {isTambahOpen && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15, 23, 42, 0.55)",
            zIndex: 9999,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 16,
          }}
        >
          <div
            style={{
              background: "var(--md-surface-1)",
              border: "1px solid var(--md-outline-variant)",
              width: "100%",
              maxWidth: 460,
              borderRadius: 14,
              overflow: "hidden",
              boxShadow: "0 20px 45px rgba(15, 23, 42, 0.24)",
            }}
          >
            <div
              style={{
                padding: "14px 18px",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                background: "var(--md-surface-2)",
                borderBottom: "1px solid var(--md-outline-variant)",
              }}
            >
              <h3 style={{ margin: 0, fontWeight: 700, fontSize: 16, color: "var(--md-on-surface)" }}>Tambah Klaster Baru</h3>
              <button
                type="button"
                onClick={() => setIsTambahOpen(false)}
                aria-label="Tutup"
                style={modalCloseBtnStyle}
              >
                <IconClose size={15} />
              </button>
            </div>
            <form onSubmit={handleTambah}>
              <div style={{ padding: 18 }}>
                <label style={labelStyle}>Nama Klaster / Rumpun Ilmu</label>
                <input
                  type="text"
                  value={namaKlaster}
                  onChange={(e) => setNamaKlaster(e.target.value)}
                  placeholder="Misal: Manajemen & Bisnis"
                  required
                  style={inputStyle}
                />
              </div>
              <div
                style={{
                  padding: "12px 18px",
                  background: "var(--md-surface-2)",
                  display: "flex",
                  justifyContent: "flex-end",
                  gap: 10,
                  borderTop: "1px solid var(--md-outline-variant)",
                }}
              >
                <button type="button" onClick={() => setIsTambahOpen(false)} className="reksa-btn reksa-btn-secondary">
                  Batal
                </button>
                <button type="submit" disabled={isSaving} className="reksa-btn reksa-btn-primary">
                  {isSaving ? "Menyimpan..." : "Simpan Klaster"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Edit */}
      {isEditOpen && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15, 23, 42, 0.55)",
            zIndex: 9999,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 16,
          }}
        >
          <div
            style={{
              background: "var(--md-surface-1)",
              border: "1px solid var(--md-outline-variant)",
              width: "100%",
              maxWidth: 460,
              borderRadius: 14,
              overflow: "hidden",
              boxShadow: "0 20px 45px rgba(15, 23, 42, 0.24)",
            }}
          >
            <div
              style={{
                padding: "14px 18px",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                background: "var(--md-surface-2)",
                borderBottom: "1px solid var(--md-outline-variant)",
              }}
            >
              <h3 style={{ margin: 0, fontWeight: 700, fontSize: 16, color: "var(--md-on-surface)" }}>Edit Nama Klaster</h3>
              <button
                type="button"
                onClick={() => setIsEditOpen(false)}
                aria-label="Tutup"
                style={modalCloseBtnStyle}
              >
                <IconClose size={15} />
              </button>
            </div>
            <form onSubmit={handleEdit}>
              <div style={{ padding: 18 }}>
                <label style={labelStyle}>Nama Klaster / Rumpun Ilmu</label>
                <input
                  type="text"
                  value={namaKlaster}
                  onChange={(e) => setNamaKlaster(e.target.value)}
                  required
                  style={inputStyle}
                />
              </div>
              <div
                style={{
                  padding: "12px 18px",
                  background: "var(--md-surface-2)",
                  display: "flex",
                  justifyContent: "flex-end",
                  gap: 10,
                  borderTop: "1px solid var(--md-outline-variant)",
                }}
              >
                <button type="button" onClick={() => setIsEditOpen(false)} className="reksa-btn reksa-btn-secondary">
                  Batal
                </button>
                <button type="submit" disabled={isSaving} className="reksa-btn reksa-btn-primary">
                  {isSaving ? "Menyimpan..." : "Simpan Perubahan"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

const tagStyle: React.CSSProperties = {
  display: "inline-flex",
  alignItems: "center",
  borderRadius: 6,
  background: "var(--md-surface-2)",
  border: "1px solid var(--md-outline-variant)",
  color: "var(--md-on-surface)",
  padding: "3px 10px",
  fontSize: 12,
  fontWeight: 600,
  fontVariantNumeric: "tabular-nums",
};

const sksTagStyle: React.CSSProperties = {
  ...tagStyle,
  background: "var(--md-primary-container)",
  border: "1px solid transparent",
  color: "var(--md-primary)",
  fontWeight: 700,
};

const labelStyle: React.CSSProperties = {
  display: "block",
  marginBottom: 6,
  fontSize: 12,
  fontWeight: 700,
  color: "var(--md-on-surface-variant)",
};

const inputStyle: React.CSSProperties = {
  width: "100%",
  height: 40,
  padding: "8px 12px",
  borderRadius: 10,
  border: "1px solid var(--md-outline-variant)",
  background: "var(--md-surface-1)",
  color: "var(--md-on-surface)",
  fontSize: 13.5,
  fontWeight: 600,
  outline: "none",
};

const modalCloseBtnStyle: React.CSSProperties = {
  width: 32,
  height: 32,
  borderRadius: 8,
  border: "1px solid var(--md-outline-variant)",
  background: "var(--md-surface-1)",
  color: "var(--md-on-surface-variant)",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  cursor: "pointer",
};
