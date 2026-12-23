"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useFeedback } from "@/components/dashboard/FeedbackProvider";
import { IconCheckCircle, IconChevronDown, IconInfo } from "@/components/dashboard/DashboardIcons";

type Matkul = {
  id: string;
  kode: string;
  nama: string;
  sks: number;
};

type DetailKlasterClientProps = {
  klaster: {
    id: string;
    nama: string;
    deskripsi: string;
  };
  matkulIsi: Matkul[];
  matkulTersedia: Matkul[];
};

export default function DetailKlasterClient({ klaster, matkulIsi, matkulTersedia }: DetailKlasterClientProps) {
  const router = useRouter();
  const { toast, confirm } = useFeedback();

  const [deskripsi, setDeskripsi] = useState(klaster.deskripsi);

  useEffect(() => {
    setDeskripsi(klaster.deskripsi);
  }, [klaster.deskripsi]);

  const [isSavingDesc, setIsSavingDesc] = useState(false);
  const [selectedMatkul, setSelectedMatkul] = useState("");
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [isAdding, setIsAdding] = useState(false);
  const [isRemovingId, setIsRemovingId] = useState<string | null>(null);

  const handleSaveDeskripsi = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingDesc(true);
    try {
      const res = await fetch(`/api/akademik/klaster/${klaster.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ deskripsi }),
      });
      if (res.ok) {
        toast.success("Deskripsi klaster berhasil disimpan.");
        router.refresh();
      } else {
        const err = await res.json();
        toast.error(err.error || "Gagal menyimpan deskripsi.");
      }
    } catch {
      toast.error("Terjadi kesalahan sistem.");
    }
    setIsSavingDesc(false);
  };

  const handleAddMatkul = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMatkul) return;

    setIsAdding(true);
    try {
      const res = await fetch(`/api/akademik/klaster/${klaster.id}/matkul`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ matkulId: selectedMatkul }),
      });
      if (res.ok) {
        setSelectedMatkul("");
        toast.success("Mata kuliah berhasil ditautkan ke klaster.");
        router.refresh();
      } else {
        const err = await res.json();
        toast.error(err.error || "Gagal menautkan mata kuliah.");
      }
    } catch {
      toast.error("Terjadi kesalahan sistem.");
    }
    setIsAdding(false);
  };

  const handleRemoveMatkul = async (matkulId: string, nama: string) => {
    const ok = await confirm({
      title: "Lepas Mata Kuliah dari Klaster?",
      message: `Mata kuliah "${nama}" akan dikeluarkan dari klaster ini.`,
      confirmLabel: "Lepas",
      tone: "danger",
    });
    if (!ok) return;

    setIsRemovingId(matkulId);
    try {
      const res = await fetch(`/api/akademik/klaster/${klaster.id}/matkul?matkulId=${matkulId}`, {
        method: "DELETE",
      });
      if (res.ok) {
        toast.success("Mata kuliah berhasil dilepas dari klaster.");
        router.refresh();
      } else {
        const err = await res.json();
        toast.error(err.error || "Gagal melepas mata kuliah.");
      }
    } catch {
      toast.error("Terjadi kesalahan sistem.");
    }
    setIsRemovingId(null);
  };

  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 18, flexDirection: "row-reverse", alignItems: "flex-start" }}>
      {/* Right Column: Descriptions & Add Course Form */}
      <div style={{ flex: "1 1 340px", display: "flex", flexDirection: "column", gap: 16 }}>
        {/* Deskripsi Klaster */}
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
              background: "var(--md-surface-2)",
              borderBottom: "1px solid var(--md-outline-variant)",
            }}
          >
            <h2 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: "var(--md-on-surface)" }}>
              Deskripsi & Tujuan Klaster
            </h2>
          </div>

          <div style={{ padding: "16px 18px" }}>
            <p style={{ fontSize: 12.5, color: "var(--md-on-surface-variant)", margin: "0 0 12px", lineHeight: 1.55 }}>
              Berikan konteks akademik klaster ini sebagai acuan pada SK Lampiran dan pemetaan penilai.
            </p>
            <form onSubmit={handleSaveDeskripsi}>
              <textarea
                value={deskripsi}
                onChange={(e) => setDeskripsi(e.target.value)}
                placeholder="Masukkan deskripsi klaster..."
                rows={4}
                style={{
                  width: "100%",
                  padding: "10px 12px",
                  borderRadius: 10,
                  border: "1px solid var(--md-outline-variant)",
                  background: "var(--md-surface-1)",
                  fontSize: 13.5,
                  color: "var(--md-on-surface)",
                  resize: "vertical",
                  outline: "none",
                  marginBottom: 12,
                  lineHeight: 1.55,
                  fontFamily: "inherit",
                }}
              />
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

        {/* Tautkan Matkul */}
        <section
          style={{
            background: "var(--md-surface-1)",
            border: "1px solid var(--md-outline-variant)",
            borderRadius: 12,
            overflow: "visible",
          }}
        >
          <div
            style={{
              padding: "14px 18px",
              background: "var(--md-surface-2)",
              borderBottom: "1px solid var(--md-outline-variant)",
              borderTopLeftRadius: 12,
              borderTopRightRadius: 12,
            }}
          >
            <h2 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: "var(--md-on-surface)" }}>
              Tautkan Mata Kuliah
            </h2>
          </div>

          <div style={{ padding: "16px 18px" }}>
            <p style={{ fontSize: 12.5, color: "var(--md-on-surface-variant)", margin: "0 0 12px", lineHeight: 1.55 }}>
              Pilih mata kuliah RPL yang belum tertaut ke klaster mana pun.
            </p>
            <form onSubmit={handleAddMatkul}>
              <div style={{ marginBottom: 14 }}>
                <label
                  style={{
                    display: "block",
                    marginBottom: 6,
                    fontSize: 12,
                    fontWeight: 700,
                    color: "var(--md-on-surface-variant)",
                  }}
                >
                  Mata Kuliah Tersedia
                </label>

                {matkulTersedia.length > 0 ? (
                  <div
                    style={{ position: "relative" }}
                    onBlur={(event) => {
                      if (!event.currentTarget.contains(event.relatedTarget)) setDropdownOpen(false);
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => setDropdownOpen(!dropdownOpen)}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: 10,
                        width: "100%",
                        minHeight: 42,
                        borderRadius: 10,
                        border: dropdownOpen ? "1px solid var(--md-primary)" : "1px solid var(--md-outline-variant)",
                        background: "var(--md-surface-1)",
                        padding: "8px 12px",
                        cursor: "pointer",
                        textAlign: "left",
                        fontFamily: "inherit",
                      }}
                    >
                      <span
                        style={{
                          minWidth: 0,
                          flex: 1,
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          whiteSpace: "nowrap",
                          fontSize: 13,
                          fontWeight: selectedMatkul ? 600 : 400,
                          color: selectedMatkul ? "var(--md-on-surface)" : "var(--md-on-surface-variant)",
                        }}
                      >
                        {selectedMatkul
                          ? (() => {
                              const found = matkulTersedia.find((m) => m.id === selectedMatkul);
                              return found ? `${found.kode} — ${found.nama}` : "Pilih mata kuliah";
                            })()
                          : "Pilih mata kuliah..."}
                      </span>
                      <span
                        style={{
                          display: "flex",
                          color: "var(--md-on-surface-variant)",
                          transform: dropdownOpen ? "rotate(180deg)" : "rotate(0deg)",
                          transition: "transform 150ms ease",
                          flexShrink: 0,
                        }}
                      >
                        <IconChevronDown size={15} />
                      </span>
                    </button>

                    {dropdownOpen && (
                      <div
                        style={{
                          position: "absolute",
                          zIndex: 30,
                          top: "calc(100% + 6px)",
                          left: 0,
                          right: 0,
                          maxHeight: 260,
                          overflowY: "auto",
                          borderRadius: 10,
                          border: "1px solid var(--md-outline-variant)",
                          background: "var(--md-surface-1)",
                          boxShadow: "0 12px 30px rgba(15, 23, 42, 0.14)",
                          padding: 6,
                        }}
                      >
                        {matkulTersedia.map((m) => {
                          const active = m.id === selectedMatkul;
                          return (
                            <button
                              key={m.id}
                              type="button"
                              onClick={() => {
                                setSelectedMatkul(m.id);
                                setDropdownOpen(false);
                              }}
                              style={{
                                width: "100%",
                                minHeight: 36,
                                borderRadius: 8,
                                border: "none",
                                padding: "7px 10px",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "space-between",
                                gap: 8,
                                fontSize: 13,
                                fontWeight: active ? 700 : 500,
                                textAlign: "left",
                                cursor: "pointer",
                                fontFamily: "inherit",
                                background: active ? "var(--md-primary-container)" : "transparent",
                                color: active ? "var(--md-on-primary-container)" : "var(--md-on-surface)",
                              }}
                            >
                              <span style={{ flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                                {m.kode} — {m.nama}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                ) : (
                  <div
                    style={{
                      padding: "10px 12px",
                      background: "var(--md-success-container)",
                      border: "1px solid var(--md-outline-variant)",
                      borderRadius: 10,
                      display: "flex",
                      gap: 8,
                      alignItems: "center",
                      color: "var(--md-success)",
                    }}
                  >
                    <IconCheckCircle size={16} />
                    <span style={{ fontSize: 12.5, fontWeight: 600, color: "var(--md-on-surface)" }}>
                      Semua matkul RPL sudah masuk klaster.
                    </span>
                  </div>
                )}
              </div>

              <button
                type="submit"
                disabled={isAdding || matkulTersedia.length === 0 || !selectedMatkul}
                className="reksa-btn reksa-btn-primary"
                style={{ width: "100%", justifyContent: "center" }}
              >
                {isAdding ? "Memproses..." : "Masukkan ke Klaster"}
              </button>
            </form>
          </div>
        </section>

        {/* Info Integritas Data */}
        <div
          style={{
            background: "var(--md-surface-2)",
            border: "1px solid var(--md-outline-variant)",
            borderRadius: 12,
            padding: "12px 14px",
            display: "flex",
            gap: 10,
            alignItems: "flex-start",
            color: "var(--md-on-surface-variant)",
          }}
        >
          <span style={{ color: "var(--md-primary)", display: "flex", flexShrink: 0, marginTop: 1 }}>
            <IconInfo size={16} />
          </span>
          <div>
            <p style={{ margin: "0 0 2px", fontWeight: 700, fontSize: 13, color: "var(--md-on-surface)" }}>
              Integritas Data Klaster
            </p>
            <p style={{ margin: 0, fontSize: 12.5, lineHeight: 1.5 }}>
              Pemetaan klaster digunakan untuk pengelompokan F-03 dan <strong>plotting penilai</strong>. Pastikan
              mata kuliah berada di rumpun ilmu yang tepat.
            </p>
          </div>
        </div>
      </div>

      {/* Left Column: Current Courses */}
      <div style={{ flex: "2 1 460px", minWidth: 0 }}>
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
              Daftar Mata Kuliah dalam Klaster
            </h2>
            <span
              style={{
                background: "var(--md-primary-container)",
                border: "1px solid var(--md-outline-variant)",
                color: "var(--md-on-primary-container)",
                borderRadius: 6,
                padding: "3px 10px",
                fontSize: 12,
                fontWeight: 700,
                fontVariantNumeric: "tabular-nums",
              }}
            >
              {matkulIsi.length} Terdaftar
            </span>
          </div>

          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", minWidth: 500, borderCollapse: "collapse" }}>
              <thead>
                <tr style={{ background: "var(--md-surface-2)", borderBottom: "1px solid var(--md-outline-variant)" }}>
                  <th style={{ padding: "10px 14px", fontSize: 11, fontWeight: 700, color: "var(--md-on-surface-variant)", textTransform: "uppercase", letterSpacing: "0.05em", textAlign: "left", width: "18%", whiteSpace: "nowrap" }}>
                    Kode
                  </th>
                  <th style={{ padding: "10px 14px", fontSize: 11, fontWeight: 700, color: "var(--md-on-surface-variant)", textTransform: "uppercase", letterSpacing: "0.05em", textAlign: "left", width: "52%", whiteSpace: "nowrap" }}>
                    Nama Mata Kuliah
                  </th>
                  <th style={{ padding: "10px 14px", fontSize: 11, fontWeight: 700, color: "var(--md-on-surface-variant)", textTransform: "uppercase", letterSpacing: "0.05em", textAlign: "center", width: "12%", whiteSpace: "nowrap" }}>
                    SKS
                  </th>
                  <th style={{ padding: "10px 14px", fontSize: 11, fontWeight: 700, color: "var(--md-on-surface-variant)", textTransform: "uppercase", letterSpacing: "0.05em", textAlign: "center", width: "18%", whiteSpace: "nowrap" }}>
                    Aksi
                  </th>
                </tr>
              </thead>
              <tbody>
                {matkulIsi.length === 0 ? (
                  <tr>
                    <td colSpan={4} style={{ padding: "32px 16px", textAlign: "center" }}>
                      <p style={{ margin: "0 0 4px", fontSize: 14, fontWeight: 700, color: "var(--md-on-surface)" }}>
                        Klaster Kosong
                      </p>
                      <p style={{ margin: 0, fontSize: 12.5, color: "var(--md-on-surface-variant)" }}>
                        Belum ada mata kuliah yang ditautkan ke dalam klaster ini.
                      </p>
                    </td>
                  </tr>
                ) : (
                  matkulIsi.map((m) => (
                    <tr
                      key={m.id}
                      style={{ borderBottom: "1px solid var(--md-outline-variant)" }}
                    >
                      <td style={{ padding: "11px 14px" }}>
                        <span
                          style={{
                            fontFamily: "monospace",
                            background: "var(--md-surface-2)",
                            color: "var(--md-primary)",
                            border: "1px solid var(--md-outline-variant)",
                            padding: "3px 8px",
                            borderRadius: 6,
                            fontSize: 12,
                            fontWeight: 700,
                          }}
                        >
                          {m.kode}
                        </span>
                      </td>
                      <td style={{ padding: "11px 14px", fontSize: 13.5, color: "var(--md-on-surface)", fontWeight: 500, lineHeight: 1.45 }}>
                        {m.nama}
                      </td>
                      <td style={{ padding: "11px 14px", textAlign: "center" }}>
                        <span
                          style={{
                            background: "var(--md-surface-2)",
                            border: "1px solid var(--md-outline-variant)",
                            padding: "3px 10px",
                            borderRadius: 6,
                            fontSize: 12.5,
                            fontWeight: 700,
                            fontVariantNumeric: "tabular-nums",
                            color: "var(--md-on-surface)",
                          }}
                        >
                          {m.sks}
                        </span>
                      </td>
                      <td style={{ padding: "11px 14px", textAlign: "center" }}>
                        <button
                          onClick={() => handleRemoveMatkul(m.id, m.nama)}
                          disabled={isRemovingId === m.id}
                          type="button"
                          style={{
                            minWidth: 68,
                            height: 30,
                            borderRadius: 8,
                            border: "1px solid color-mix(in srgb, var(--md-error) 35%, transparent)",
                            background: "var(--md-error-container)",
                            color: "var(--md-error)",
                            fontSize: 12,
                            fontWeight: 700,
                            cursor: isRemovingId === m.id ? "not-allowed" : "pointer",
                            opacity: isRemovingId === m.id ? 0.55 : 1,
                          }}
                        >
                          {isRemovingId === m.id ? "..." : "Lepas"}
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}
