"use client";

import { PageHero } from "@/components/dashboard/UIComponents";
import { StatCard } from "@/components/dashboard/SirestiCards";
import { useState } from "react";
import { useFeedback } from "@/components/dashboard/FeedbackProvider";
import { IconClose } from "@/components/dashboard/DashboardIcons";

type Matkul = {
  id: string;
  kode: string;
  namaMatkul: string;
  sks: number;
  semester: number;
  kelompok: string;
  konsentrasi: string;
  isRpl: boolean;
};

export default function KurikulumClient({
  initialData,
  initialRplCount,
}: {
  initialData: Matkul[];
  initialRplCount: number;
}) {
  const { toast, confirm } = useFeedback();
  const [matkulList, setMatkulList] = useState<Matkul[]>(initialData);
  const [rplCount, setRplCount] = useState(initialRplCount);
  const [showAddForm, setShowAddForm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterSemester, setFilterSemester] = useState<number | null>(null);

  // Form state
  const [formData, setFormData] = useState({
    kode: "",
    namaMatkul: "",
    sks: "3",
    semester: "1",
    kelompok: "",
    konsentrasi: "",
  });

  // Toggle RPL status
  async function toggleRpl(id: string) {
    try {
      const res = await fetch(`/api/akademik/matkul/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "toggle_rpl" }),
      });
      const data = await res.json();
      if (data.success) {
        setMatkulList((prev) =>
          prev.map((m) => (m.id === id ? { ...m, isRpl: data.isRpl } : m))
        );
        setRplCount((prev) => (data.isRpl ? prev + 1 : prev - 1));
        toast.success(data.isRpl ? "Mata kuliah diaktifkan untuk jalur RPL." : "Mata kuliah dinonaktifkan dari jalur RPL.");
      } else {
        toast.error(data.message || "Gagal mengubah status RPL.");
      }
    } catch {
      toast.error("Koneksi gagal. Silakan coba lagi.");
    }
  }

  // Delete matkul
  async function deleteMatkul(id: string, nama: string) {
    const ok = await confirm({
      title: "Hapus Mata Kuliah?",
      message: `Mata kuliah "${nama}" beserta seluruh CPMK dan relasi klasternya akan dihapus permanen.`,
      confirmLabel: "Hapus",
      tone: "danger",
    });
    if (!ok) return;

    try {
      const res = await fetch(`/api/akademik/matkul/${id}`, { method: "DELETE" });
      const data = await res.json();
      if (data.success) {
        const removed = matkulList.find((m) => m.id === id);
        setMatkulList((prev) => prev.filter((m) => m.id !== id));
        if (removed?.isRpl) setRplCount((prev) => prev - 1);
        toast.success("Mata kuliah berhasil dihapus.");
      } else {
        toast.error(data.message || "Gagal menghapus mata kuliah.");
      }
    } catch {
      toast.error("Koneksi gagal.");
    }
  }

  // Add matkul
  async function handleAddSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);

    try {
      const res = await fetch("/api/akademik/matkul", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kode: formData.kode,
          namaMatkul: formData.namaMatkul,
          sks: Number(formData.sks),
          semester: Number(formData.semester),
          kelompok: formData.kelompok,
          konsentrasi: formData.konsentrasi,
        }),
      });
      const data = await res.json();
      if (res.ok && data.data) {
        setMatkulList((prev) =>
          [...prev, data.data].sort((a, b) =>
            a.semester !== b.semester
              ? a.semester - b.semester
              : a.namaMatkul.localeCompare(b.namaMatkul)
          )
        );
        setRplCount((prev) => prev + 1);
        setFormData({ kode: "", namaMatkul: "", sks: "3", semester: "1", kelompok: "", konsentrasi: "" });
        setShowAddForm(false);
        toast.success("Mata kuliah baru berhasil ditambahkan.");
      } else {
        toast.error(data.message || "Gagal menyimpan mata kuliah.");
      }
    } catch {
      toast.error("Koneksi gagal.");
    } finally {
      setLoading(false);
    }
  }

  // Filter
  const filtered = matkulList.filter((m) => {
    const matchSearch =
      !searchQuery ||
      m.namaMatkul.toLowerCase().includes(searchQuery.toLowerCase()) ||
      m.kode.toLowerCase().includes(searchQuery.toLowerCase());
    const matchSemester = filterSemester === null || m.semester === filterSemester;
    return matchSearch && matchSemester;
  });

  const semesters = [1, 2, 3, 4, 5, 6, 7, 8];
  const totalSksAll = matkulList.reduce((sum, m) => sum + (Number(m.sks) || 0), 0);
  const totalSksRpl = matkulList
    .filter((m) => m.isRpl)
    .reduce((sum, m) => sum + (Number(m.sks) || 0), 0);
  const filteredSks = filtered.reduce((sum, m) => sum + (Number(m.sks) || 0), 0);
  const wajibLulusSks = 144;
  const maksRplSks = 100;

  return (
    <div>
      <PageHero
        badgeIcon="MK"
        title="Master Kurikulum"
        subtitle="Basis data seluruh mata kuliah prodi S1 Manajemen (standar kelulusan 144 SKS)."
        tone="primary"
        rightContent={
          <div style={{ display: "flex", gap: 8, alignItems: "center", justifyContent: "flex-end", flexWrap: "wrap" }}>
            <span style={heroChipStyle}>
              Total: {matkulList.length} MK ({totalSksAll} SKS)
            </span>
            <span style={heroChipStyle}>
              RPL: {rplCount} MK ({totalSksRpl} SKS)
            </span>
            <span style={heroChipStyle}>Wajib Lulus S1: {wajibLulusSks} SKS</span>
            <button
              type="button"
              className="reksa-btn reksa-btn-primary"
              onClick={() => setShowAddForm(true)}
            >
              + Tambah Matkul
            </button>
          </div>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 w-full" style={{ marginBottom: 14 }}>
        <StatCard
          label="Total Katalog Kurikulum"
          value={`${totalSksAll} SKS`}
          note={`${matkulList.length} mata kuliah (termasuk semua konsentrasi)`}
          tone="primary"
          isTextValue
        />
        <StatCard
          label="Tersedia Jalur RPL"
          value={`${totalSksRpl} SKS`}
          note={`${rplCount} mata kuliah aktif RPL (maks. klaim ${maksRplSks} SKS)`}
          tone="success"
          isTextValue
        />
        <StatCard
          label="Wajib Lulus S1 Manajemen"
          value={`${wajibLulusSks} SKS`}
          note={`Minimal sisa kuliah ${wajibLulusSks - maksRplSks} SKS (termasuk Skripsi)`}
          tone="info"
          isTextValue
        />
        <StatCard
          label={filterSemester ? `Semester ${filterSemester} (Tampil)` : "Sedang Ditampilkan"}
          value={`${filteredSks} SKS`}
          note={`${filtered.length} mata kuliah sesuai filter`}
          tone="secondary"
          isTextValue
        />
      </div>

      <div
        className="md-card"
        style={{
          marginTop: 0,
          marginBottom: 14,
          padding: 14,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 12,
          flexWrap: "wrap",
        }}
      >
        <div style={{ position: "relative", flex: "1 1 280px", maxWidth: 420 }}>
          <svg
            width={15}
            height={15}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            style={{
              position: "absolute",
              left: 12,
              top: "50%",
              transform: "translateY(-50%)",
              color: "var(--md-on-surface-variant)",
              pointerEvents: "none",
            }}
          >
            <circle cx="11" cy="11" r="8" />
            <line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
          <input
            type="text"
            placeholder="Cari kode atau nama matkul..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{
              width: "100%",
              height: 38,
              background: "var(--md-surface-1)",
              border: "1px solid var(--md-outline-variant)",
              borderRadius: 10,
              padding: "0 12px 0 36px",
              fontSize: 13,
              fontWeight: 500,
              color: "var(--md-on-surface)",
              outline: "none",
            }}
          />
        </div>
        <div style={{ display: "flex", gap: 6, justifyContent: "flex-end", flexWrap: "wrap" }}>
          <button type="button" onClick={() => setFilterSemester(null)} style={filterButtonStyle(filterSemester === null)}>
            Semua
          </button>
          {semesters.map((s) => (
            <button key={s} type="button" onClick={() => setFilterSemester(s)} style={filterButtonStyle(filterSemester === s)}>
              S{s}
            </button>
          ))}
        </div>
      </div>

      {/* Add Form Modal */}
      {showAddForm && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 9999,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 16,
            background: "rgba(15, 23, 42, 0.55)",
          }}
        >
          <div
            style={{
              width: "100%",
              maxWidth: 600,
              overflow: "hidden",
              background: "var(--md-surface-1)",
              border: "1px solid var(--md-outline-variant)",
              boxShadow: "0 20px 45px rgba(15, 23, 42, 0.24)",
              borderRadius: 14,
            }}
          >
            <div
              style={{
                padding: "14px 18px",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: 14,
                background: "var(--md-surface-2)",
                borderBottom: "1px solid var(--md-outline-variant)",
              }}
            >
              <h3 style={{ margin: 0, fontWeight: 700, fontSize: 16, color: "var(--md-on-surface)" }}>
                Tambah Mata Kuliah Baru
              </h3>
              <button
                onClick={() => setShowAddForm(false)}
                type="button"
                aria-label="Tutup"
                style={{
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
                }}
              >
                <IconClose size={15} />
              </button>
            </div>
            <form onSubmit={handleAddSubmit}>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
                  gap: 12,
                  padding: 18,
                  background: "var(--md-surface-1)",
                }}
              >
                <div>
                  <label style={labelStyle}>Kode Matkul *</label>
                  <input
                    type="text"
                    required
                    value={formData.kode}
                    onChange={(e) => setFormData({ ...formData, kode: e.target.value })}
                    placeholder="Contoh: MK001"
                    style={{ ...inputStyle, fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace" }}
                  />
                </div>
                <div style={{ gridColumn: "span 2" }}>
                  <label style={labelStyle}>Nama Mata Kuliah *</label>
                  <input
                    type="text"
                    required
                    value={formData.namaMatkul}
                    onChange={(e) => setFormData({ ...formData, namaMatkul: e.target.value })}
                    placeholder="Masukkan nama mata kuliah"
                    style={inputStyle}
                  />
                </div>
                <div>
                  <label style={labelStyle}>Bobot SKS</label>
                  <select
                    value={formData.sks}
                    onChange={(e) => setFormData({ ...formData, sks: e.target.value })}
                    style={{ ...inputStyle, cursor: "pointer" }}
                  >
                    <option value="2">2 SKS</option>
                    <option value="3">3 SKS</option>
                    <option value="4">4 SKS</option>
                    <option value="6">6 SKS</option>
                  </select>
                </div>
                <div>
                  <label style={labelStyle}>Semester</label>
                  <input
                    type="number"
                    min={1}
                    max={8}
                    value={formData.semester}
                    onChange={(e) => setFormData({ ...formData, semester: e.target.value })}
                    style={inputStyle}
                  />
                </div>
                <div>
                  <label style={labelStyle}>Kelompok (MKWN/MKK/dst)</label>
                  <input
                    type="text"
                    value={formData.kelompok}
                    onChange={(e) => setFormData({ ...formData, kelompok: e.target.value })}
                    placeholder="Contoh: MKK"
                    style={inputStyle}
                  />
                </div>
                <div>
                  <label style={labelStyle}>Konsentrasi</label>
                  <input
                    type="text"
                    value={formData.konsentrasi}
                    onChange={(e) => setFormData({ ...formData, konsentrasi: e.target.value })}
                    placeholder="Contoh: Manajemen Keuangan"
                    style={inputStyle}
                  />
                </div>
              </div>
              <div
                style={{
                  display: "flex",
                  gap: 10,
                  justifyContent: "flex-end",
                  padding: "12px 18px",
                  background: "var(--md-surface-2)",
                  borderTop: "1px solid var(--md-outline-variant)",
                }}
              >
                <button type="button" onClick={() => setShowAddForm(false)} className="reksa-btn reksa-btn-secondary">
                  Batal
                </button>
                <button type="submit" disabled={loading} className="reksa-btn reksa-btn-primary">
                  {loading ? "Menyimpan..." : "Simpan Matkul"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Table */}
      <div className="md-card" style={{ overflow: "hidden", padding: 0 }}>
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", minWidth: 860, borderCollapse: "collapse" }}>
            <thead>
              <tr
                style={{
                  background: "var(--md-surface-2)",
                  borderBottom: "1px solid var(--md-outline-variant)",
                }}
              >
                {["No", "SMT", "Kode", "Nama Mata Kuliah", "SKS", "Kelompok", "Status RPL", "Aksi"].map(
                  (h, i) => (
                    <th
                      key={h}
                      style={{
                        padding: "10px 14px",
                        fontSize: 11,
                        fontWeight: 700,
                        color: "var(--md-on-surface-variant)",
                        textTransform: "uppercase",
                        letterSpacing: "0.05em",
                        textAlign: [0, 1, 4, 6, 7].includes(i) ? "center" : "left",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {h}
                    </th>
                  )
                )}
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} style={{ padding: "32px 16px", textAlign: "center" }}>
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
                      MK
                    </div>
                    <p style={{ fontSize: 13.5, color: "var(--md-on-surface-variant)", fontWeight: 600, margin: 0 }}>
                      {searchQuery || filterSemester
                        ? "Tidak ditemukan mata kuliah yang sesuai filter."
                        : "Belum ada data mata kuliah."}
                    </p>
                  </td>
                </tr>
              ) : (
                filtered.map((m, index) => (
                  <tr
                    key={m.id}
                    style={{
                      borderBottom: index === filtered.length - 1 ? "none" : "1px solid var(--md-outline-variant)",
                    }}
                  >
                    {/* No */}
                    <td style={{ padding: "11px 14px", textAlign: "center" }}>
                      <span style={{ color: "var(--md-on-surface-variant)", fontSize: 13, fontWeight: 600, fontVariantNumeric: "tabular-nums" }}>
                        {index + 1}
                      </span>
                    </td>
                    {/* Semester */}
                    <td style={{ padding: "11px 14px", textAlign: "center" }}>
                      <span style={smtBadgeStyle}>S{m.semester}</span>
                    </td>
                    {/* Kode */}
                    <td style={{ padding: "11px 14px" }}>
                      <span
                        style={{
                          fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace",
                          fontWeight: 700,
                          color: "var(--md-primary)",
                          fontSize: 12.5,
                        }}
                      >
                        {m.kode}
                      </span>
                    </td>
                    {/* Nama */}
                    <td style={{ padding: "11px 14px" }}>
                      <div style={{ fontWeight: 600, fontSize: 13.5, color: "var(--md-on-surface)", lineHeight: 1.4 }}>
                        {m.namaMatkul}
                      </div>
                      <div style={{ fontSize: 11.5, color: "var(--md-on-surface-variant)", marginTop: 2 }}>
                        {m.konsentrasi || "Prodi Reguler"}
                      </div>
                    </td>
                    {/* SKS */}
                    <td style={{ padding: "11px 14px", textAlign: "center" }}>
                      <span style={sksBadgeStyle}>{m.sks} SKS</span>
                    </td>
                    {/* Kelompok */}
                    <td style={{ padding: "11px 14px" }}>
                      <span style={{ fontSize: 12, color: "var(--md-on-surface-variant)", fontWeight: 600 }}>
                        {m.kelompok}
                      </span>
                    </td>
                    {/* Toggle RPL */}
                    <td style={{ padding: "11px 14px", textAlign: "center" }}>
                      <label
                        style={{
                          position: "relative",
                          display: "inline-block",
                          width: 42,
                          height: 22,
                          cursor: "pointer",
                        }}
                      >
                        <input
                          type="checkbox"
                          checked={m.isRpl}
                          onChange={() => toggleRpl(m.id)}
                          style={{ opacity: 0, width: 0, height: 0 }}
                        />
                        <span
                          style={{
                            position: "absolute",
                            inset: 0,
                            borderRadius: 999,
                            background: m.isRpl ? "var(--md-primary)" : "var(--md-outline-variant)",
                            transition: "background 200ms ease",
                          }}
                        >
                          <span
                            style={{
                              position: "absolute",
                              width: 16,
                              height: 16,
                              borderRadius: "50%",
                              background: "#fff",
                              top: 3,
                              left: m.isRpl ? 23 : 3,
                              transition: "left 200ms ease",
                              boxShadow: "0 1px 3px rgba(0,0,0,0.2)",
                            }}
                          />
                        </span>
                      </label>
                    </td>
                    {/* Aksi */}
                    <td style={{ padding: "11px 14px", textAlign: "center" }}>
                      <button
                        type="button"
                        onClick={() => deleteMatkul(m.id, m.namaMatkul)}
                        title="Hapus"
                        className="reksa-btn reksa-btn-danger-outline"
                        style={{ height: 30, minHeight: 30, padding: "0 12px", fontSize: 12 }}
                      >
                        Hapus
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Summary footer */}
      <div
        style={{
          marginTop: 12,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          padding: "6px 4px",
        }}
      >
        <span style={{ fontSize: 12, fontWeight: 600, color: "var(--md-on-surface-variant)", fontVariantNumeric: "tabular-nums" }}>
          Menampilkan {filtered.length} dari {matkulList.length} mata kuliah
        </span>
        <span style={{ fontSize: 12, fontWeight: 600, color: "var(--md-on-surface-variant)", fontVariantNumeric: "tabular-nums" }}>
          Total SKS Aktif RPL: {matkulList.filter((m) => m.isRpl).reduce((acc, m) => acc + m.sks, 0)} SKS
        </span>
      </div>
    </div>
  );
}

// Styles
const smtBadgeStyle: React.CSSProperties = {
  display: "inline-flex",
  alignItems: "center",
  borderRadius: 6,
  background: "var(--md-surface-2)",
  border: "1px solid var(--md-outline-variant)",
  color: "var(--md-on-surface-variant)",
  padding: "3px 9px",
  fontSize: 11.5,
  fontWeight: 700,
  fontVariantNumeric: "tabular-nums",
};

const sksBadgeStyle: React.CSSProperties = {
  display: "inline-flex",
  alignItems: "center",
  borderRadius: 6,
  background: "var(--md-surface-2)",
  border: "1px solid var(--md-outline-variant)",
  color: "var(--md-on-surface)",
  padding: "3px 10px",
  fontSize: 12,
  fontWeight: 700,
  fontVariantNumeric: "tabular-nums",
};

const labelStyle: React.CSSProperties = {
  display: "block",
  fontSize: 12,
  fontWeight: 700,
  color: "var(--md-on-surface-variant)",
  marginBottom: 6,
};

const heroChipStyle: React.CSSProperties = {
  height: 38,
  display: "inline-flex",
  alignItems: "center",
  borderRadius: 10,
  background: "rgba(255,255,255,0.12)",
  color: "#f8fafc",
  border: "1px solid rgba(255,255,255,0.22)",
  padding: "0 14px",
  fontSize: 13,
  fontWeight: 600,
  fontVariantNumeric: "tabular-nums",
  whiteSpace: "nowrap",
};

function filterButtonStyle(active: boolean): React.CSSProperties {
  return {
    borderRadius: 8,
    height: 32,
    border: active ? "1px solid var(--md-primary)" : "1px solid var(--md-outline-variant)",
    background: active ? "var(--md-primary)" : "var(--md-surface-1)",
    color: active ? "var(--md-on-primary)" : "var(--md-on-surface-variant)",
    padding: "0 11px",
    fontSize: 12,
    fontWeight: 700,
    cursor: "pointer",
    fontVariantNumeric: "tabular-nums",
  };
}

const inputStyle: React.CSSProperties = {
  width: "100%",
  height: 40,
  background: "var(--md-surface-1)",
  border: "1px solid var(--md-outline-variant)",
  borderRadius: 10,
  padding: "0 12px",
  fontSize: 13.5,
  fontWeight: 500,
  color: "var(--md-on-surface)",
  outline: "none",
};
