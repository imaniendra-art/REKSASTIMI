"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useFeedback } from "@/components/dashboard/FeedbackProvider";
import { IconClose } from "@/components/dashboard/DashboardIcons";

type CpmkType = {
  id: string;
  nomorUrut: number;
  deskripsiCpmk: string;
};

type MatkulDetailProps = {
  matkul: {
    id: string;
    kode: string;
    namaMatkul: string;
    sks: number;
    semester: number;
    deskripsi: string;
  };
  initialCpmkList: CpmkType[];
};

export default function MatkulDetailClient({ matkul, initialCpmkList }: MatkulDetailProps) {
  const router = useRouter();
  const { toast, confirm } = useFeedback();
  const [deskripsi, setDeskripsi] = useState(matkul.deskripsi || "");
  const [cpmkList, setCpmkList] = useState<CpmkType[]>(initialCpmkList);
  const [isSavingDesc, setIsSavingDesc] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [newCpmkUrut, setNewCpmkUrut] = useState(cpmkList.length + 1);
  const [newCpmkDesc, setNewCpmkDesc] = useState("");
  const [isSavingCpmk, setIsSavingCpmk] = useState(false);
  const [isDeletingId, setIsDeletingId] = useState<string | null>(null);

  const sortedCpmkList = [...cpmkList].sort((a, b) => a.nomorUrut - b.nomorUrut);

  const handleSaveDeskripsi = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingDesc(true);
    try {
      const res = await fetch(`/api/akademik/matkul/${matkul.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ deskripsi }),
      });
      if (res.ok) {
        toast.success("Deskripsi mata kuliah berhasil disimpan.");
        router.refresh();
      } else {
        const data = await res.json();
        toast.error(data.error || "Gagal menyimpan deskripsi.");
      }
    } catch {
      toast.error("Terjadi kesalahan sistem.");
    }
    setIsSavingDesc(false);
  };

  const handleAddCpmk = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCpmkDesc.trim()) return;

    setIsSavingCpmk(true);
    try {
      const res = await fetch(`/api/akademik/matkul/${matkul.id}/cpmk`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nomorUrut: newCpmkUrut,
          deskripsiCpmk: newCpmkDesc,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        setCpmkList((prev) => [
          ...prev,
          {
            id: data.data._id,
            nomorUrut: data.data.nomorUrut,
            deskripsiCpmk: data.data.deskripsiCpmk,
          },
        ]);
        setNewCpmkUrut((prev) => prev + 1);
        setNewCpmkDesc("");
        setIsModalOpen(false);
        toast.success("CPMK baru berhasil ditambahkan.");
        router.refresh();
      } else {
        const errData = await res.json();
        toast.error(errData.error || "Gagal menambah CPMK.");
      }
    } catch {
      toast.error("Terjadi kesalahan sistem.");
    }
    setIsSavingCpmk(false);
  };

  const handleDeleteCpmk = async (cpmkId: string) => {
    const ok = await confirm({
      title: "Hapus CPMK?",
      message: "Butir Capaian Pembelajaran Mata Kuliah ini akan dihapus permanen.",
      confirmLabel: "Hapus",
      tone: "danger",
    });
    if (!ok) return;

    setIsDeletingId(cpmkId);
    try {
      const res = await fetch(`/api/akademik/cpmk/${cpmkId}`, {
        method: "DELETE",
      });

      if (res.ok) {
        setCpmkList((prev) => prev.filter((c) => c.id !== cpmkId));
        toast.success("CPMK berhasil dihapus.");
        router.refresh();
      } else {
        toast.error("Gagal menghapus CPMK.");
      }
    } catch {
      toast.error("Terjadi kesalahan sistem.");
    }
    setIsDeletingId(null);
  };

  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 360px), 1fr))", gap: 16, alignItems: "start" }}>
      <section
        style={{
          background: "var(--md-surface-1)",
          border: "1px solid var(--md-outline-variant)",
          borderRadius: 12,
          overflow: "hidden",
        }}
      >
        <div
          style={{
            padding: "16px 18px",
            background: "var(--md-surface-2)",
            borderBottom: "1px solid var(--md-outline-variant)",
          }}
        >
          <h2 style={{ margin: "0 0 10px", fontSize: 16, fontWeight: 700, color: "var(--md-on-surface)", lineHeight: 1.3 }}>
            {matkul.namaMatkul}
          </h2>
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            <span style={tagStyle}>{matkul.kode}</span>
            <span style={tagStyle}>{matkul.sks} SKS</span>
            <span style={tagStyle}>Semester {matkul.semester}</span>
          </div>
        </div>

        <div style={{ padding: "16px 18px" }}>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 14 }}>
            <MiniStat label="Jumlah CPMK" value={String(cpmkList.length)} />
            <MiniStat label="Status" value="Aktif RPL" />
          </div>

          <form onSubmit={handleSaveDeskripsi}>
            <label style={labelStyle}>Deskripsi & Tujuan Mata Kuliah</label>
            <textarea
              value={deskripsi}
              onChange={(e) => setDeskripsi(e.target.value)}
              rows={8}
              placeholder="Tuliskan deskripsi kompetensi utama mata kuliah ini..."
              style={textareaStyle}
            />
            <p style={{ marginTop: 8, marginBottom: 12, fontSize: 12.5, color: "var(--md-on-surface-variant)", lineHeight: 1.5 }}>
              Deskripsi ini menjadi panduan mahasiswa saat mengisi evaluasi diri F-03.
            </p>
            <button
              type="submit"
              disabled={isSavingDesc}
              className="reksa-btn reksa-btn-primary"
              style={{ width: "100%", justifyContent: "center" }}
            >
              {isSavingDesc ? "Menyimpan..." : "Simpan Deskripsi"}
            </button>
          </form>
        </div>
      </section>

      <section
        style={{
          background: "var(--md-surface-1)",
          border: "1px solid var(--md-outline-variant)",
          borderRadius: 12,
          overflow: "hidden",
        }}
      >
        <div
          style={{
            padding: "14px 18px",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 10,
            flexWrap: "wrap",
            borderBottom: "1px solid var(--md-outline-variant)",
            background: "var(--md-surface-2)",
          }}
        >
          <h2 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: "var(--md-on-surface)" }}>
            Daftar CPMK
          </h2>
          <button
            onClick={() => {
              setNewCpmkUrut(cpmkList.length + 1);
              setNewCpmkDesc("");
              setIsModalOpen(true);
            }}
            type="button"
            className="reksa-btn reksa-btn-primary"
            style={{ minHeight: 34, padding: "0 14px", fontSize: 12.5 }}
          >
            + Tambah CPMK
          </button>
        </div>

        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", minWidth: 540, borderCollapse: "collapse" }}>
            <thead>
              <tr style={{ background: "var(--md-surface-2)", borderBottom: "1px solid var(--md-outline-variant)" }}>
                <th style={{ ...thStyle, width: 110, textAlign: "center" }}>Ref</th>
                <th style={{ ...thStyle, textAlign: "left" }}>Capaian Pembelajaran</th>
                <th style={{ ...thStyle, width: 100, textAlign: "center" }}>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {sortedCpmkList.length === 0 ? (
                <tr>
                  <td colSpan={3} style={{ padding: "34px 16px", textAlign: "center" }}>
                    <p style={{ margin: "0 0 4px", fontSize: 14, fontWeight: 700, color: "var(--md-on-surface)" }}>
                      Belum ada CPMK
                    </p>
                    <p style={{ margin: 0, fontSize: 12.5, color: "var(--md-on-surface-variant)" }}>
                      Tambahkan capaian pembelajaran sebagai dasar penilaian RPL.
                    </p>
                  </td>
                </tr>
              ) : (
                sortedCpmkList.map((c) => (
                  <tr key={c.id} style={{ borderBottom: "1px solid var(--md-outline-variant)" }}>
                    <td style={{ padding: "11px 14px", textAlign: "center" }}>
                      <span
                        style={{
                          background: "var(--md-primary-container)",
                          color: "var(--md-on-primary-container)",
                          border: "1px solid var(--md-outline-variant)",
                          padding: "3px 10px",
                          borderRadius: 6,
                          fontSize: 12,
                          fontWeight: 700,
                          fontVariantNumeric: "tabular-nums",
                        }}
                      >
                        CPMK-{c.nomorUrut}
                      </span>
                    </td>
                    <td style={{ padding: "11px 14px", fontSize: 13.5, color: "var(--md-on-surface)", lineHeight: 1.55 }}>
                      {c.deskripsiCpmk}
                    </td>
                    <td style={{ padding: "11px 14px", textAlign: "center" }}>
                      <button
                        onClick={() => handleDeleteCpmk(c.id)}
                        disabled={isDeletingId === c.id}
                        type="button"
                        style={{
                          minWidth: 64,
                          height: 30,
                          borderRadius: 8,
                          border: "1px solid color-mix(in srgb, var(--md-error) 35%, transparent)",
                          background: "var(--md-error-container)",
                          color: "var(--md-error)",
                          fontSize: 12,
                          fontWeight: 700,
                          cursor: isDeletingId === c.id ? "not-allowed" : "pointer",
                          opacity: isDeletingId === c.id ? 0.55 : 1,
                        }}
                      >
                        {isDeletingId === c.id ? "..." : "Hapus"}
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {isModalOpen && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15, 23, 42, 0.45)",
            zIndex: 9999,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 16,
            backdropFilter: "blur(4px)",
          }}
        >
          <div
            style={{
              background: "var(--md-surface-1)",
              border: "1px solid var(--md-outline-variant)",
              width: "100%",
              maxWidth: 520,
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
              <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: "var(--md-on-surface)" }}>
                Tambah Capaian Pembelajaran (CPMK)
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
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
            <form onSubmit={handleAddCpmk}>
              <div style={{ padding: 18 }}>
                <div style={{ display: "grid", gridTemplateColumns: "110px 1fr", gap: 12, alignItems: "start" }}>
                  <div>
                    <label style={labelStyle}>Urutan</label>
                    <input
                      type="number"
                      value={newCpmkUrut}
                      onChange={(e) => setNewCpmkUrut(parseInt(e.target.value) || 1)}
                      required
                      min={1}
                      style={inputStyle}
                    />
                  </div>
                  <div>
                    <label style={labelStyle}>Deskripsi CPMK</label>
                    <textarea
                      value={newCpmkDesc}
                      onChange={(e) => setNewCpmkDesc(e.target.value)}
                      required
                      rows={5}
                      placeholder="Contoh: Mampu menganalisis konsep utama mata kuliah sesuai pengalaman kerja."
                      style={{ ...textareaStyle, minHeight: 124 }}
                    />
                  </div>
                </div>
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
                <button type="button" onClick={() => setIsModalOpen(false)} className="reksa-btn reksa-btn-secondary">
                  Batal
                </button>
                <button type="submit" disabled={isSavingCpmk} className="reksa-btn reksa-btn-primary">
                  {isSavingCpmk ? "Menyimpan..." : "Simpan CPMK"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

function MiniStat({ label, value }: { label: string; value: string }) {
  return (
    <div
      style={{
        borderRadius: 10,
        background: "var(--md-surface-2)",
        border: "1px solid var(--md-outline-variant)",
        padding: "10px 12px",
      }}
    >
      <p style={{ margin: 0, fontSize: 11.5, fontWeight: 600, color: "var(--md-on-surface-variant)" }}>{label}</p>
      <p style={{ margin: "3px 0 0", fontSize: 14, fontWeight: 700, color: "var(--md-on-surface)", fontVariantNumeric: "tabular-nums" }}>
        {value}
      </p>
    </div>
  );
}

const labelStyle: React.CSSProperties = {
  display: "block",
  marginBottom: 6,
  fontSize: 12,
  fontWeight: 700,
  color: "var(--md-on-surface-variant)",
};

const tagStyle: React.CSSProperties = {
  display: "inline-flex",
  alignItems: "center",
  borderRadius: 6,
  background: "var(--md-surface-1)",
  border: "1px solid var(--md-outline-variant)",
  color: "var(--md-on-surface)",
  padding: "3px 10px",
  fontSize: 12,
  fontWeight: 600,
  fontVariantNumeric: "tabular-nums",
};

const textareaStyle: React.CSSProperties = {
  width: "100%",
  minHeight: 160,
  padding: "10px 12px",
  borderRadius: 10,
  border: "1px solid var(--md-outline-variant)",
  background: "var(--md-surface-1)",
  color: "var(--md-on-surface)",
  fontSize: 13.5,
  lineHeight: 1.55,
  resize: "vertical",
  outline: "none",
  fontFamily: "inherit",
};

const inputStyle: React.CSSProperties = {
  width: "100%",
  height: 42,
  padding: "8px 10px",
  borderRadius: 10,
  border: "1px solid var(--md-outline-variant)",
  background: "var(--md-surface-1)",
  color: "var(--md-on-surface)",
  fontSize: 14,
  fontWeight: 700,
  textAlign: "center",
  outline: "none",
  fontVariantNumeric: "tabular-nums",
};

const thStyle: React.CSSProperties = {
  padding: "10px 14px",
  fontSize: 11,
  fontWeight: 700,
  color: "var(--md-on-surface-variant)",
  textTransform: "uppercase",
  letterSpacing: "0.05em",
  whiteSpace: "nowrap",
};
