"use client";

import { useMemo, useState } from "react";
import { saveF02 } from "./actions";
import Link from "next/link";

type Matkul = {
  id: string;
  kode: string;
  namaMatkul: string;
  sks: number;
  semester: number;
  isRpl?: boolean;
};

type Profile = {
  name: string;
  nik: string;
  pob: string;
  dob: string;
  gender: string;
};

export default function FormF02Client({
  profile,
  matkulPerSemester,
  pilihanUser,
  initialConcentration,
  concentrationOptions,
}: {
  profile: Profile;
  matkulPerSemester: Record<number, Matkul[]>;
  pilihanUser: Record<string, string>;
  initialConcentration: string;
  concentrationOptions: string[];
}) {
  const semesters = useMemo(() => {
    return Object.keys(matkulPerSemester)
      .map(Number)
      .sort((a, b) => a - b);
  }, [matkulPerSemester]);

  // Initial sensible default: if user already has saved choices, use them.
  // Otherwise, automatically pre-select recommended courses up to 100 SKS.
  const initialSelections = useMemo(() => {
    if (pilihanUser && Object.keys(pilihanUser).length > 0) {
      return pilihanUser;
    }
    const defaults: Record<string, string> = {};
    let accumulatedSks = 0;
    for (const sem of semesters) {
      const list = matkulPerSemester[sem] || [];
      for (const mk of list) {
        if (mk.isRpl !== false && accumulatedSks + (Number(mk.sks) || 0) <= 100) {
          defaults[mk.id] = "Perolehan";
          accumulatedSks += Number(mk.sks) || 0;
        }
      }
    }
    return defaults;
  }, [pilihanUser, matkulPerSemester, semesters]);

  const [activeSemester, setActiveSemester] = useState<number>(semesters[0] || 1);
  const [selections, setSelections] = useState<Record<string, string>>(initialSelections);
  const [concentration, setConcentration] = useState(initialConcentration || "-");
  const [isSaving, setIsSaving] = useState(false);
  const [hasSaved, setHasSaved] = useState(false);
  const [saveMessage, setSaveMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const selectedItems = useMemo(() => {
    const allMatkul = semesters.flatMap((semester) => matkulPerSemester[semester] || []);
    return allMatkul.filter((mk) => selections[mk.id]);
  }, [matkulPerSemester, selections, semesters]);

  const totalSks = selectedItems.reduce((sum, mk) => sum + (Number(mk.sks) || 0), 0);
  const transferCount = selectedItems.filter((mk) => selections[mk.id] === "Transfer").length;
  const perolehanCount = selectedItems.filter((mk) => selections[mk.id] === "Perolehan").length;
  const activeMatkul = matkulPerSemester[activeSemester] || [];

  const handleToggleMatkul = (matkulId: string, checked: boolean) => {
    setHasSaved(false);
    setSelections((prev) => {
      const next = { ...prev };
      if (checked) {
        next[matkulId] = next[matkulId] || "Perolehan";
      } else {
        delete next[matkulId];
      }
      return next;
    });
  };

  const handleJenisChange = (matkulId: string, jenis: string) => {
    setHasSaved(false);
    setSelections((prev) => ({
      ...prev,
      [matkulId]: jenis,
    }));
  };

  const handlePilihSemua = (semester: number) => {
    setHasSaved(false);
    const semesterMatkul = matkulPerSemester[semester] || [];
    const selectable = semesterMatkul.filter((mk) => mk.isRpl !== false);
    const allSelected = selectable.length > 0 && selectable.every((mk) => selections[mk.id]);

    setSelections((prev) => {
      const next = { ...prev };
      selectable.forEach((mk) => {
        if (allSelected) {
          delete next[mk.id];
        } else {
          next[mk.id] = next[mk.id] || "Perolehan";
        }
      });
      return next;
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setSaveMessage(null);

    const dataToSave = Object.keys(selections).map((matkulId) => ({
      matkulId,
      jenisPengajuan: selections[matkulId],
    }));

    const result = await saveF02(dataToSave, concentration);
    setIsSaving(false);
    if (result.success) {
      setHasSaved(true);
    } else {
      setSaveMessage({
        type: "error",
        text: result.message,
      });
    }
  };

  return (
    <form onSubmit={handleSave} style={{ display: "flex", flexDirection: "column", gap: 20, paddingBottom: 60, marginTop: 14 }}>
      {/* ── Bagian 1: Data Mahasiswa ── */}
      <section
        style={{
          borderRadius: 12,
          background: "var(--md-surface-1)",
          border: "1px solid var(--md-outline-variant)",
          overflow: "hidden",
        }}
      >
        <div
          style={{
            padding: "16px 22px",
            background: "var(--md-surface-2)",
            borderBottom: "1px solid var(--md-outline-variant)",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: 10,
          }}
        >
          <div>
            <h2 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: "var(--md-on-surface)" }}>
              1. Data Diri Mahasiswa RPL
            </h2>
          </div>
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              padding: "4px 10px",
              borderRadius: 6,
              background: "var(--md-surface-1)",
              border: "1px solid var(--md-outline-variant)",
              fontSize: 12,
              fontWeight: 700,
              color: "var(--md-primary)",
            }}
          >
            <span>✓</span>
            <span>Disinkronkan dari Biodata PDDIKTI</span>
          </div>
        </div>

        <div style={{ padding: 22 }}>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 14 }}>
            <ReadOnlyField label="NAMA LENGKAP (KTP)" value={profile.name} />
            <ReadOnlyField label="NIK (NOMOR KTP)" value={profile.nik} />
            <ReadOnlyField label="TEMPAT, TANGGAL LAHIR" value={`${profile.pob}, ${profile.dob}`} />
            <ReadOnlyField label="JENIS KELAMIN" value={profile.gender} />
          </div>
        </div>
      </section>

      {/* ── Bagian 2: Pemilihan Mata Kuliah ── */}
      <section
        style={{
          borderRadius: 12,
          background: "var(--md-surface-1)",
          border: "1px solid var(--md-outline-variant)",
          overflow: "hidden",
        }}
      >
        <div
          style={{
            padding: "16px 22px",
            background: "var(--md-surface-2)",
            borderBottom: "1px solid var(--md-outline-variant)",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 14,
            flexWrap: "wrap",
          }}
        >
          <div>
            <h2 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: "var(--md-on-surface)" }}>
              2. Klaim Mata Kuliah Konversi RPL
            </h2>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
            <label
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 8,
                border: "1px solid var(--md-outline-variant)",
                background: "var(--md-surface-1)",
                borderRadius: 8,
                padding: "4px 10px 4px 12px",
                minHeight: 38,
              }}
            >
              <span style={{ fontSize: 12, fontWeight: 700, textTransform: "uppercase", color: "var(--md-on-surface-variant)", letterSpacing: "0.04em" }}>
                Konsentrasi:
              </span>
              <select
                value={concentration}
                onChange={(e) => {
                  setHasSaved(false);
                  setConcentration(e.target.value);
                }}
                style={{
                  height: 28,
                  borderRadius: 6,
                  border: "none",
                  background: "transparent",
                  color: "var(--md-on-surface)",
                  fontSize: 13,
                  fontWeight: 700,
                  outline: "none",
                  cursor: "pointer",
                }}
              >
                <option value="-">- UMUM -</option>
                {(concentrationOptions || []).map((item) => (
                  <option key={item} value={item}>
                    {(item || "").toUpperCase()}
                  </option>
                ))}
              </select>
            </label>

            <SummaryPill label="Mata Kuliah" value={`${selectedItems.length}`} />
            <SummaryPill label="Total Klaim" value={`${totalSks} / 100 SKS`} highlight />
            <SummaryPill label="Transfer" value={`${transferCount}`} />
            <SummaryPill label="Perolehan" value={`${perolehanCount}`} />
          </div>
        </div>

        {/* Semester Navigator Tabs */}
        <div
          style={{
            padding: "12px 20px",
            borderBottom: "1px solid var(--md-outline-variant)",
            background: "var(--md-surface-1)",
            display: "flex",
            gap: 8,
            overflowX: "auto",
          }}
        >
          {semesters.map((semester) => {
            const count = (matkulPerSemester[semester] || []).filter((mk) => selections[mk.id]).length;
            const isActive = semester === activeSemester;

            return (
              <button
                key={semester}
                type="button"
                onClick={() => setActiveSemester(semester)}
                style={{
                  border: isActive ? "1px solid var(--md-primary)" : "1px solid var(--md-outline-variant)",
                  background: isActive ? "var(--md-primary)" : "var(--md-surface-2)",
                  color: isActive ? "var(--md-on-primary)" : "var(--md-on-surface)",
                  borderRadius: 8,
                  padding: "7px 14px",
                  fontSize: 13,
                  fontWeight: 700,
                  whiteSpace: "nowrap",
                  cursor: "pointer",
                  transition: "all 0.16s ease",
                }}
              >
                SEMESTER {semester} {count > 0 ? `(${count})` : ""}
              </button>
            );
          })}
        </div>

        {/* Table Container */}
        <div style={{ padding: "18px 20px" }}>
          <div style={{ overflow: "hidden", borderRadius: 14, border: "1px solid var(--md-outline-variant)", background: "var(--md-surface-1)" }}>
            {/* Table Toolbar */}
            <div
              style={{
                background: "var(--md-surface-2)",
                padding: "10px 16px",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 12,
                borderBottom: "1.5px solid var(--md-outline-variant)",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <span style={{ fontSize: 12, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.04em", color: "var(--md-primary)" }}>
                  DAFTAR MATA KULIAH SEMESTER {activeSemester}
                </span>
                <span
                  style={{
                    fontSize: 12,
                    fontWeight: 700,
                    borderRadius: 6,
                    padding: "2px 8px",
                    background: "var(--md-surface-1)",
                    border: "1px solid var(--md-outline-variant)",
                    color: "var(--md-on-surface-variant)",
                  }}
                >
                  {activeMatkul.length} MATA KULIAH
                </span>
              </div>

              <button
                type="button"
                onClick={() => handlePilihSemua(activeSemester)}
                style={{
                  border: "1px solid var(--md-outline-variant)",
                  background: "var(--md-surface-1)",
                  color: "var(--md-primary)",
                  borderRadius: 8,
                  padding: "6px 12px",
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: "pointer",
                  textTransform: "uppercase",
                  letterSpacing: "0.04em",
                  transition: "all 0.15s ease",
                }}
              >
                {activeMatkul.filter((mk) => mk.isRpl !== false).length > 0 &&
                activeMatkul.filter((mk) => mk.isRpl !== false).every((mk) => selections[mk.id])
                  ? `BATAL PILIH SEMUA`
                  : `PILIH SEMUA SEMESTER ${activeSemester}`}
              </button>
            </div>

            {/* Table */}
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", minWidth: 840, borderCollapse: "collapse" }}>
                <thead>
                  <tr style={{ background: "var(--md-surface-2)", borderBottom: "1.5px solid var(--md-outline-variant)" }}>
                    <th style={{ padding: "10px 12px", fontSize: 12, fontWeight: 700, textAlign: "center", width: 50, color: "var(--md-on-surface)", letterSpacing: "0.04em" }}>NO</th>
                    <th style={{ padding: "10px 12px", fontSize: 12, fontWeight: 700, textAlign: "center", width: 110, color: "var(--md-on-surface)", letterSpacing: "0.04em" }}>KODE MK</th>
                    <th style={{ padding: "10px 16px", fontSize: 12, fontWeight: 700, textAlign: "left", color: "var(--md-on-surface)", letterSpacing: "0.04em" }}>NAMA MATA KULIAH</th>
                    <th style={{ padding: "10px 12px", fontSize: 12, fontWeight: 700, textAlign: "center", width: 80, color: "var(--md-on-surface)", letterSpacing: "0.04em" }}>BOBOT</th>
                    <th style={{ padding: "10px 12px", fontSize: 12, fontWeight: 700, textAlign: "center", width: 80, color: "var(--md-on-surface)", letterSpacing: "0.04em" }}>KLAIM</th>
                    <th style={{ padding: "10px 16px", fontSize: 12, fontWeight: 700, textAlign: "center", width: 270, color: "var(--md-on-surface)", letterSpacing: "0.04em" }}>JALUR PENGAJUAN RPL</th>
                  </tr>
                </thead>
                <tbody>
                  {activeMatkul.length === 0 ? (
                    <tr>
                      <td colSpan={6} style={{ padding: 28, textAlign: "center", color: "var(--md-on-surface-variant)", fontSize: 13, fontWeight: 700 }}>
                        Tidak ada mata kuliah pada semester ini.
                      </td>
                    </tr>
                  ) : (
                    activeMatkul.map((mk, idx) => {
                      const isSelectable = mk.isRpl !== false;
                      const isSelected = Boolean(selections[mk.id]);

                      return (
                        <tr
                          key={mk.id}
                          style={{
                            borderBottom: "1px solid var(--md-outline-variant)",
                            background: !isSelectable
                              ? "var(--md-surface-2)"
                              : isSelected
                              ? "rgba(14, 165, 164, 0.08)"
                              : "var(--md-surface-1)",
                            color: !isSelectable ? "var(--md-on-surface-variant)" : "var(--md-on-surface)",
                            transition: "background 0.15s ease",
                          }}
                        >
                          <td style={{ padding: "10px 12px", textAlign: "center", fontSize: 12, fontWeight: 700, color: "var(--md-on-surface-variant)" }}>
                            {idx + 1}
                          </td>
                          <td style={{ padding: "10px 12px", textAlign: "center", fontSize: 12, fontWeight: 700, fontVariantNumeric: "tabular-nums", color: "var(--md-on-surface)" }}>
                            {mk.kode}
                          </td>
                          <td style={{ padding: "10px 16px", fontSize: 13, fontWeight: 700 }}>
                            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                              <span>{(mk.namaMatkul || (mk as any).nama || mk.kode || "Mata Kuliah").toUpperCase()}</span>
                              {!isSelectable && (
                                <span
                                  style={{
                                    borderRadius: 6,
                                    padding: "2px 8px",
                                    background: "var(--md-surface-2)",
                                    color: "var(--md-on-surface-variant)",
                                    fontSize: 12,
                                    fontWeight: 600,
                                    border: "1px solid var(--md-outline-variant)",
                                    textTransform: "uppercase",
                                  }}
                                >
                                  Wajib Kuliah Reguler
                                </span>
                              )}
                            </div>
                          </td>
                          <td style={{ padding: "10px 12px", textAlign: "center", fontWeight: 700, color: "var(--md-primary)", fontSize: 13 }}>
                            {mk.sks} SKS
                          </td>
                          <td style={{ padding: "10px 12px", textAlign: "center" }}>
                            {isSelectable ? (
                              <input
                                type="checkbox"
                                checked={isSelected}
                                onChange={(e) => handleToggleMatkul(mk.id, e.target.checked)}
                                style={{ width: 19, height: 19, cursor: "pointer", accentColor: "var(--md-primary)" }}
                                aria-label={`Pilih ${mk.namaMatkul || "Mata Kuliah"}`}
                              />
                            ) : (
                              <span style={{ color: "var(--md-on-surface-variant)", fontWeight: 700 }}>-</span>
                            )}
                          </td>
                          <td style={{ padding: "10px 16px", textAlign: "center" }}>
                            {isSelectable ? (
                              <select
                                value={selections[mk.id] || "Perolehan"}
                                disabled={!isSelected}
                                onChange={(e) => handleJenisChange(mk.id, e.target.value)}
                                style={{
                                  width: "100%",
                                  minHeight: 38,
                                  borderRadius: 10,
                                  border: isSelected ? "1px solid var(--md-primary)" : "1px solid var(--md-outline-variant)",
                                  background: isSelected ? "var(--md-surface-2)" : "var(--md-surface-1)",
                                  color: "var(--md-on-surface)",
                                  padding: "0 10px",
                                  fontSize: 12,
                                  fontWeight: 700,
                                  outline: "none",
                                  opacity: isSelected ? 1 : 0.45,
                                  cursor: isSelected ? "pointer" : "not-allowed",
                                }}
                              >
                                <option value="Perolehan">PEROLEHAN (PENGALAMAN KERJA)</option>
                                <option value="Transfer">TRANSFER (KULIAH / DIPLOMA / SARJANA)</option>
                              </select>
                            ) : (
                              <span style={{ color: "var(--md-on-surface-variant)", fontSize: 12, fontWeight: 700 }}>-</span>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>

      {/* Error Message Toast if save failed */}
      {saveMessage && saveMessage.type === "error" && (
        <div
          style={{
            padding: "14px 18px",
            borderRadius: 14,
            fontWeight: 700,
            fontSize: 13,
            background: "var(--md-error-container)",
            color: "var(--md-error)",
            border: "1px solid var(--md-error)",
          }}
        >
          {saveMessage.text}
        </div>
      )}

      {/* Sticky Bottom Summary & Submit Bar */}
      <div
        style={{
          position: "sticky",
          bottom: 16,
          zIndex: 20,
          padding: "16px 24px",
          border: "1px solid var(--md-outline-variant)",
          borderRadius: 12,
          background: "var(--md-surface-1)",
          boxShadow: "0 10px 30px rgba(0, 0, 0, 0.12)",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 16,
          flexWrap: "wrap",
        }}
      >
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <p style={{ margin: 0, fontSize: 14, color: "var(--md-on-surface)", fontWeight: 700 }}>
              TOTAL KLAIM TERPILIH: <span style={{ color: "var(--md-primary)", fontSize: 16 }}>{totalSks} SKS</span>
            </p>
            <span
              style={{
                borderRadius: 6,
                padding: "3px 10px",
                background: totalSks > 100 ? "var(--md-error-container)" : "var(--md-surface-2)",
                color: totalSks > 100 ? "var(--md-error)" : "var(--md-primary)",
                fontSize: 12,
                fontWeight: 700,
                border: "1px solid var(--md-outline-variant)",
              }}
            >
              {selectedItems.length} MATA KULIAH {totalSks > 100 ? "(Maks 100 SKS)" : ""}
            </span>
          </div>
          <p style={{ margin: "3px 0 0", fontSize: 12, color: "var(--md-on-surface-variant)", fontWeight: 500 }}>
            Maksimal rekomendasi konversi RPL Tipe A adalah 100 SKS. Pengajuan ini akan menjadi acuan Test Asesmen Mandiri.
          </p>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          {hasSaved ? (
            <>
              <div
                style={{
                  background: "var(--md-success)",
                  color: "#ffffff",
                  borderRadius: 10,
                  padding: "11px 20px",
                  fontSize: 13,
                  fontWeight: 700,
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 8,
                  letterSpacing: "0.02em",
                }}
              >
                <span>✓</span>
                <span>FORMULIR APLIKASI F-02 BERHASIL TERSIMPAN</span>
              </div>
              <Link
                href="/dashboard/mahasiswa/f03"
                style={{
                  background: "var(--md-primary)",
                  color: "var(--md-on-primary)",
                  borderRadius: 10,
                  padding: "11px 22px",
                  fontSize: 13,
                  fontWeight: 700,
                  textDecoration: "none",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 8,
                  letterSpacing: "0.01em",
                  transition: "all 0.18s ease",
                }}
              >
                <span>Lanjut ke Form F-03 →</span>
              </Link>
              <Link
                href="/dashboard/mahasiswa/asesmen"
                style={{
                  background: "var(--md-surface-2)",
                  color: "var(--md-on-surface)",
                  border: "1px solid var(--md-outline-variant)",
                  borderRadius: 10,
                  padding: "11px 18px",
                  fontSize: 13,
                  fontWeight: 700,
                  textDecoration: "none",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                }}
              >
                <span>Test Kompetensi LMS (+Poin F03)</span>
              </Link>
            </>
          ) : (
            <>
              <button
                type="submit"
                disabled={isSaving}
                style={{
                  background: isSaving ? "var(--md-surface-2)" : "var(--md-primary)",
                  color: isSaving ? "var(--md-on-surface-variant)" : "var(--md-on-primary)",
                  border: "none",
                  borderRadius: 10,
                  padding: "11px 24px",
                  fontSize: 14,
                  fontWeight: 700,
                  cursor: isSaving ? "not-allowed" : "pointer",
                  transition: "all 0.18s ease",
                  letterSpacing: "0.01em",
                }}
              >
                {isSaving ? "Menyimpan Data..." : "Simpan Formulir F02 →"}
              </button>

              {pilihanUser && Object.keys(pilihanUser).length > 0 && (
                <Link
                  href="/dashboard/mahasiswa/f03"
                  style={{
                    background: "var(--md-surface-2)",
                    color: "var(--md-on-surface)",
                    border: "1px solid var(--md-outline-variant)",
                    borderRadius: 10,
                    padding: "11px 20px",
                    fontSize: 13,
                    fontWeight: 700,
                    textDecoration: "none",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 6,
                  }}
                >
                  <span>Lanjut ke Form F-03 →</span>
                </Link>
              )}
            </>
          )}
        </div>
      </div>
    </form>
  );
}

function ReadOnlyField({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <label
        style={{
          display: "block",
          marginBottom: 6,
          fontSize: 12,
          fontWeight: 700,
          color: "var(--md-on-surface-variant)",
          textTransform: "uppercase",
          letterSpacing: "0.04em",
        }}
      >
        {label}
      </label>
      <div
        style={{
          background: "var(--md-surface-2)",
          border: "1px solid var(--md-outline-variant)",
          borderRadius: 12,
          minHeight: 44,
          display: "flex",
          alignItems: "center",
          padding: "0 13px",
          fontSize: 13,
          fontWeight: 700,
          color: "var(--md-on-surface)",
          textTransform: "uppercase",
        }}
      >
        {value || "-"}
      </div>
    </div>
  );
}

function SummaryPill({ label, value, highlight = false }: { label: string; value: string; highlight?: boolean }) {
  return (
    <div
      style={{
        border: highlight ? "1px solid var(--md-primary)" : "1px solid var(--md-outline-variant)",
        background: highlight ? "var(--md-surface-2)" : "var(--md-surface-1)",
        color: highlight ? "var(--md-primary)" : "var(--md-on-surface)",
        borderRadius: 6,
        padding: "4px 10px",
        display: "inline-flex",
        alignItems: "center",
        gap: 6,
        whiteSpace: "nowrap",
        fontSize: 12,
      }}
    >
      <span style={{ fontSize: 12, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.03em", opacity: 0.85 }}>
        {label}:
      </span>
      <strong style={{ fontSize: 12, fontWeight: 700 }}>{value}</strong>
    </div>
  );
}
