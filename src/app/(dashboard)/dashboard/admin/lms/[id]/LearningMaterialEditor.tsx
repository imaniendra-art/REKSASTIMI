"use client";

import React, { useState } from "react";
import { useFeedback } from "@/components/dashboard/FeedbackProvider";
import { getYoutubeEmbedUrl } from "@/lib/youtube";

export type MatkulWithCpmk = {
  id: string;
  kode: string;
  namaMatkul: string;
  cpmks?: { id: string; nomorUrut: number; deskripsiCpmk: string }[];
};

const compactTextStyle = {
  minWidth: 0,
  overflow: "hidden",
  textOverflow: "ellipsis",
  whiteSpace: "nowrap",
} as const;

export function LearningMaterialEditor({
  materials,
  onChange,
  matkuls,
}: {
  materials: any[];
  onChange: (newMaterials: any[]) => void;
  matkuls: MatkulWithCpmk[];
}) {
  const { confirm, toast } = useFeedback();
  const [expandedIndex, setExpandedIndex] = useState<number | null>(null);
  const [uploadingIndex, setUploadingIndex] = useState<number | null>(null);

  const [modal, setModal] = useState<{
    isOpen: boolean;
    mIndex: number;
    pIndex: number;
    data: any;
  }>({ isOpen: false, mIndex: -1, pIndex: -1, data: null });

  const handleAddMaterial = () => {
    const newMaterial = {
      title: "",
      description: "",
      videoUrl: "",
      pdfUrl: "",
      pdfSourceType: "URL",
      courseId: matkuls[0]?.id || "",
      courseName: matkuls[0]?.namaMatkul || "",
      cpmkIds: [],
      order: materials.length + 1,
      isActive: true,
      pretestQuestions: [],
    };
    onChange([...materials, newMaterial]);
    setExpandedIndex(materials.length);
  };

  const handleUpdateMaterial = (index: number, key: string, value: any) => {
    const newMaterials = [...materials];
    newMaterials[index] = { ...newMaterials[index], [key]: value };
    if (key === "courseId") {
      const found = matkuls.find((m) => m.id === value);
      newMaterials[index].courseName = found ? found.namaMatkul : "";
      newMaterials[index].cpmkIds = [];
    }
    onChange(newMaterials);
  };

  const handleToggleCpmk = (mIdx: number, cpmkId: string) => {
    const current: string[] = Array.isArray(materials[mIdx].cpmkIds) ? materials[mIdx].cpmkIds : [];
    const next = current.includes(cpmkId)
      ? current.filter((id) => id !== cpmkId)
      : [...current, cpmkId];
    handleUpdateMaterial(mIdx, "cpmkIds", next);
  };

  const handleMoveMaterial = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= materials.length) return;
    const next = [...materials];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    const reordered = next.map((m, i) => ({ ...m, order: i + 1 }));
    onChange(reordered);
    setExpandedIndex(target);
  };

  const handleUploadPdf = async (mIdx: number, file: File | null) => {
    if (!file) return;
    if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
      toast.error("Hanya file PDF yang diperbolehkan.");
      return;
    }
    if (file.size > 20 * 1024 * 1024) {
      toast.error("Ukuran file PDF maksimal 20 MB.");
      return;
    }

    setUploadingIndex(mIdx);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/admin/asesmen/upload-pdf", {
        method: "POST",
        body: fd,
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message || "Gagal mengunggah PDF.");
      const next = [...materials];
      next[mIdx] = {
        ...next[mIdx],
        pdfUrl: json.data.url,
        pdfSourceType: "UPLOAD",
      };
      onChange(next);
      toast.success(`Modul "${file.name}" berhasil diunggah.`);
    } catch (err: any) {
      toast.error(err.message || "Gagal mengunggah modul PDF.");
    } finally {
      setUploadingIndex(null);
    }
  };

  const handleRemoveMaterial = async (index: number) => {
    const ok = await confirm({
      title: "Hapus Materi?",
      message: "Hapus materi ini beserta seluruh soal pretest di dalamnya?",
      confirmLabel: "Hapus",
      tone: "danger",
    });
    if (ok) {
      const filtered = materials.filter((_, i) => i !== index).map((m, i) => ({ ...m, order: i + 1 }));
      onChange(filtered);
      setExpandedIndex(null);
    }
  };

  const openPretestModal = (mIndex: number, pIndex = -1) => {
    const data =
      pIndex === -1
        ? {
            questionText: "",
            options: [
              { label: "A", text: "" },
              { label: "B", text: "" },
              { label: "C", text: "" },
              { label: "D", text: "" },
            ],
            correctAnswer: "A",
            score: 10,
            isActive: true,
          }
        : JSON.parse(JSON.stringify(materials[mIndex].pretestQuestions[pIndex]));
    setModal({ isOpen: true, mIndex, pIndex, data });
  };

  const closePretestModal = () => setModal({ isOpen: false, mIndex: -1, pIndex: -1, data: null });

  const savePretestModal = () => {
    if (!modal.data.questionText?.trim()) {
      toast.error("Pertanyaan pretest wajib diisi.");
      return;
    }
    const newMaterials = [...materials];
    const { mIndex, pIndex, data } = modal;
    if (pIndex === -1) {
      data.order = (newMaterials[mIndex].pretestQuestions?.length || 0) + 1;
      newMaterials[mIndex].pretestQuestions = [...(newMaterials[mIndex].pretestQuestions || []), data];
    } else {
      newMaterials[mIndex].pretestQuestions[pIndex] = data;
    }
    onChange(newMaterials);
    closePretestModal();
  };

  const updateModalData = (key: string, value: any) => {
    if (key.startsWith("opt-")) {
      const optLabel = key.split("-")[1];
      const newOptions = modal.data.options.map((opt: any) =>
        opt.label === optLabel ? { ...opt, text: value } : opt
      );
      setModal({ ...modal, data: { ...modal.data, options: newOptions } });
    } else {
      setModal({ ...modal, data: { ...modal.data, [key]: value } });
    }
  };

  const handleRemovePretest = async (mIndex: number, pIndex: number) => {
    const ok = await confirm({
      title: "Hapus Soal Pretest?",
      message: "Yakin ingin menghapus soal pretest ini?",
      confirmLabel: "Hapus",
      tone: "danger",
    });
    if (ok) {
      const newMaterials = [...materials];
      newMaterials[mIndex].pretestQuestions = newMaterials[mIndex].pretestQuestions.filter(
        (_: any, i: number) => i !== pIndex
      );
      onChange(newMaterials);
    }
  };

  const labelStyle: React.CSSProperties = {
    display: "grid",
    gap: 6,
    fontSize: 12.5,
    fontWeight: 600,
    color: "var(--md-on-surface-variant)",
    minWidth: 0,
  };

  return (
    <div style={{ marginTop: 8, minWidth: 0 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, marginBottom: 12, minWidth: 0 }}>
        <h3 style={{ fontSize: 14.5, fontWeight: 700, color: "var(--md-on-surface)", margin: 0 }}>
          Unit Materi Pembelajaran & Pretest ({materials.length})
        </h3>
        <button type="button" onClick={handleAddMaterial} className="reksa-btn reksa-btn-primary" style={{ minHeight: 32, padding: "0 12px", fontSize: 12 }}>
          + Tambah Materi
        </button>
      </div>

      {materials.length === 0 && (
        <div
          style={{
            padding: 24,
            textAlign: "center",
            background: "var(--md-surface-2)",
            borderRadius: 12,
            border: "1px dashed var(--md-outline)",
            color: "var(--md-on-surface-variant)",
            fontSize: 13,
          }}
        >
          Belum ada unit materi pembelajaran. Klik <strong>+ Tambah Materi</strong> untuk mulai mengisi deskripsi, video, PDF modul, dan pretest.
        </div>
      )}

      <div style={{ display: "grid", gap: 12, minWidth: 0 }}>
        {materials.map((m, mIdx) => {
          const selectedMatkul = matkuls.find((mk) => mk.id === m.courseId);
          const embedUrl = m.videoUrl ? getYoutubeEmbedUrl(m.videoUrl) : "";
          const isUploadedPdf = String(m.pdfUrl || "").startsWith("/uploads/");
          const previewHref = isUploadedPdf
            ? `/api/files/preview?file=${encodeURIComponent(m.pdfUrl)}`
            : m.pdfUrl;

          return (
            <div
              key={m._id || mIdx}
              style={{
                background: "var(--md-surface-2)",
                border: "1px solid var(--md-outline-variant)",
                borderRadius: 12,
                overflow: "hidden",
                opacity: m.isActive === false ? 0.72 : 1,
                minWidth: 0,
              }}
            >
              <div
                style={{
                  padding: "12px 16px",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: 10,
                  cursor: "pointer",
                  background: expandedIndex === mIdx ? "var(--md-primary-container)" : "transparent",
                  minWidth: 0,
                }}
                onClick={() => setExpandedIndex(expandedIndex === mIdx ? null : mIdx)}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0 }}>
                  <div
                    style={{
                      width: 26,
                      height: 26,
                      borderRadius: 7,
                      background: m.isActive === false ? "var(--md-outline)" : "var(--md-primary)",
                      color: "#fff",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: 12,
                      fontWeight: 700,
                      flexShrink: 0,
                    }}
                  >
                    {mIdx + 1}
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <strong style={{ ...compactTextStyle, display: "block", fontSize: 13.5, color: "var(--md-on-surface)" }}>
                      {m.title || "Materi Tanpa Judul"}{m.isActive === false ? " (Non-Aktif)" : ""}
                    </strong>
                    <div style={{ ...compactTextStyle, fontSize: 11.5, color: "var(--md-on-surface-variant)", marginTop: 1 }}>
                      {m.description?.trim() ? "Deskripsi ✓" : "Deskripsi ✗"} · {embedUrl ? "Video ✓" : "Video ✗"} · {m.pdfUrl ? "PDF ✓" : "PDF ✗"} · {m.pretestQuestions?.length || 0} Pretest · {m.courseName || "Umum"}
                    </div>
                  </div>
                </div>
                <div style={{ display: "flex", gap: 4, flexShrink: 0 }} onClick={(e) => e.stopPropagation()}>
                  <button
                    type="button"
                    disabled={mIdx === 0}
                    onClick={() => handleMoveMaterial(mIdx, -1)}
                    className="reksa-btn reksa-btn-secondary"
                    style={{ minHeight: 28, padding: "0 8px", fontSize: 11 }}
                    title="Geser ke atas"
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    disabled={mIdx === materials.length - 1}
                    onClick={() => handleMoveMaterial(mIdx, 1)}
                    className="reksa-btn reksa-btn-secondary"
                    style={{ minHeight: 28, padding: "0 8px", fontSize: 11 }}
                    title="Geser ke bawah"
                  >
                    ↓
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRemoveMaterial(mIdx)}
                    className="reksa-btn reksa-btn-danger"
                    style={{ minHeight: 28, padding: "0 9px", fontSize: 11.5 }}
                  >
                    Hapus
                  </button>
                </div>
              </div>

              {expandedIndex === mIdx && (
                <div style={{ padding: 16, borderTop: "1px solid var(--md-outline-variant)", display: "grid", gap: 14, minWidth: 0 }}>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <label style={labelStyle}>
                      Judul Materi *
                      <input
                        type="text"
                        value={m.title}
                        onChange={(e) => handleUpdateMaterial(mIdx, "title", e.target.value)}
                        className="reksa-input"
                        placeholder="Mis. Pengantar Manajemen Strategis"
                      />
                    </label>
                    <label style={labelStyle}>
                      Terkait Mata Kuliah
                      <select
                        value={m.courseId || ""}
                        onChange={(e) => handleUpdateMaterial(mIdx, "courseId", e.target.value)}
                        className="reksa-input"
                      >
                        <option value="">Tidak Spesifik</option>
                        {matkuls.map((mk) => (
                          <option key={mk.id} value={mk.id}>
                            {mk.kode} - {mk.namaMatkul}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>

                  {/* Deskripsi Materi (sebelumnya tidak ada inputnya) */}
                  <label style={labelStyle}>
                    Deskripsi / Ringkasan Materi
                    <textarea
                      value={m.description || ""}
                      onChange={(e) => handleUpdateMaterial(mIdx, "description", e.target.value)}
                      className="reksa-input"
                      style={{ minHeight: 96 }}
                      placeholder="Tuliskan ringkasan konsep kunci, tujuan belajar, atau poin penting yang harus dipahami mahasiswa..."
                    />
                  </label>

                  {/* CPMK terkait mata kuliah */}
                  {selectedMatkul && Array.isArray(selectedMatkul.cpmks) && selectedMatkul.cpmks.length > 0 && (
                    <div style={{ display: "grid", gap: 6 }}>
                      <span style={{ fontSize: 12.5, fontWeight: 600, color: "var(--md-on-surface-variant)" }}>
                        Kaitan CPMK ({selectedMatkul.kode})
                      </span>
                      <div style={{ display: "grid", gap: 6, maxHeight: 160, overflowY: "auto", padding: 10, borderRadius: 10, background: "var(--md-surface-1)", border: "1px solid var(--md-outline-variant)" }}>
                        {selectedMatkul.cpmks.map((c) => {
                          const checked = Array.isArray(m.cpmkIds) && m.cpmkIds.includes(c.id);
                          return (
                            <label key={c.id} style={{ display: "flex", gap: 8, alignItems: "flex-start", fontSize: 12, color: "var(--md-on-surface)", cursor: "pointer" }}>
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => handleToggleCpmk(mIdx, c.id)}
                                style={{ marginTop: 2 }}
                              />
                              <span>
                                <strong>CPMK {c.nomorUrut}:</strong> {c.deskripsiCpmk}
                              </span>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Video YouTube + Live Preview */}
                  <div style={{ display: "grid", gap: 8 }}>
                    <label style={labelStyle}>
                      Link Video YouTube
                      <input
                        type="text"
                        value={m.videoUrl || ""}
                        onChange={(e) => handleUpdateMaterial(mIdx, "videoUrl", e.target.value)}
                        className="reksa-input"
                        placeholder="Tempel URL YouTube, youtu.be, Shorts, atau tag iframe"
                      />
                    </label>
                    {embedUrl && (
                      <div style={{ borderRadius: 10, overflow: "hidden", border: "1px solid var(--md-outline-variant)", maxWidth: 420 }}>
                        <iframe
                          src={embedUrl}
                          title={`Preview ${m.title || "Video"}`}
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                          allowFullScreen
                          style={{ width: "100%", aspectRatio: "16/9", border: "none", display: "block", background: "#000" }}
                        />
                      </div>
                    )}
                  </div>

                  {/* PDF Upload atau URL Eksternal */}
                  <div style={{ display: "grid", gap: 8, padding: 12, borderRadius: 10, background: "var(--md-surface-1)", border: "1px solid var(--md-outline-variant)" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                      <span style={{ fontSize: 12.5, fontWeight: 700, color: "var(--md-on-surface)" }}>
                        Modul PDF (Upload Server atau URL Eksternal)
                      </span>
                      <label className="reksa-btn reksa-btn-secondary" style={{ minHeight: 30, padding: "0 12px", fontSize: 11.5, cursor: uploadingIndex === mIdx ? "not-allowed" : "pointer" }}>
                        {uploadingIndex === mIdx ? "Mengunggah..." : "Upload File PDF (Maks 20 MB)"}
                        <input
                          type="file"
                          accept="application/pdf,.pdf"
                          disabled={uploadingIndex === mIdx}
                          style={{ display: "none" }}
                          onChange={(e) => {
                            const f = e.target.files?.[0] || null;
                            void handleUploadPdf(mIdx, f);
                            e.target.value = "";
                          }}
                        />
                      </label>
                    </div>
                    <input
                      type="text"
                      value={m.pdfUrl || ""}
                      onChange={(e) => {
                        const val = e.target.value;
                        const next = [...materials];
                        next[mIdx] = {
                          ...next[mIdx],
                          pdfUrl: val,
                          pdfSourceType: val.startsWith("/uploads/") ? "UPLOAD" : "URL",
                        };
                        onChange(next);
                      }}
                      className="reksa-input"
                      placeholder="https://drive.google.com/... atau hasil upload otomatis di atas"
                    />
                    {m.pdfUrl && (
                      <div style={{ display: "flex", gap: 12, alignItems: "center", fontSize: 12 }}>
                        <span style={{ color: "var(--md-success)", fontWeight: 600 }}>
                          Sumber: {isUploadedPdf ? "File Lokal Server" : "Tautan Eksternal"}
                        </span>
                        <a href={previewHref} target="_blank" rel="noreferrer" style={{ color: "var(--md-primary)", fontWeight: 700 }}>
                          Pratinjau PDF &rarr;
                        </a>
                      </div>
                    )}
                  </div>

                  {/* Status aktif materi */}
                  <label style={{ display: "inline-flex", alignItems: "center", gap: 8, fontSize: 12.5, fontWeight: 600, color: "var(--md-on-surface)", cursor: "pointer" }}>
                    <input
                      type="checkbox"
                      checked={m.isActive !== false}
                      onChange={(e) => handleUpdateMaterial(mIdx, "isActive", e.target.checked)}
                    />
                    Tampilkan materi ini kepada mahasiswa (Aktif)
                  </label>

                  {/* Pretest */}
                  <div style={{ marginTop: 4, borderTop: "1px dashed var(--md-outline)", paddingTop: 14, minWidth: 0 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, marginBottom: 10 }}>
                      <h4 style={{ fontSize: 13.5, fontWeight: 700, color: "var(--md-on-surface)", margin: 0 }}>
                        Soal Pretest / Latihan ({m.pretestQuestions?.length || 0})
                      </h4>
                      <button type="button" onClick={() => openPretestModal(mIdx)} className="reksa-btn reksa-btn-secondary" style={{ minHeight: 28, padding: "0 10px", fontSize: 11.5 }}>
                        + Tambah Pretest
                      </button>
                    </div>

                    {(!m.pretestQuestions || m.pretestQuestions.length === 0) ? (
                      <div style={{ padding: 14, textAlign: "center", color: "var(--md-on-surface-variant)", fontSize: 12.5, border: "1px dashed var(--md-outline)", borderRadius: 10 }}>
                        Opsional — jika kosong, mahasiswa dapat langsung melanjutkan ke materi berikutnya setelah membaca/menonton.
                      </div>
                    ) : (
                      <div style={{ display: "grid", gap: 8, minWidth: 0 }}>
                        {m.pretestQuestions.map((q: any, pIdx: number) => (
                          <div
                            key={q._id || pIdx}
                            style={{
                              background: "var(--md-surface-1)",
                              border: "1px solid var(--md-outline-variant)",
                              borderRadius: 10,
                              padding: "10px 14px",
                              display: "flex",
                              justifyContent: "space-between",
                              alignItems: "center",
                              gap: 10,
                              minWidth: 0,
                            }}
                          >
                            <div style={{ overflow: "hidden", flex: 1, minWidth: 0 }}>
                              <div style={{ fontSize: 13, fontWeight: 600, color: "var(--md-on-surface)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                                {pIdx + 1}. {q.questionText || "Soal Kosong"}
                              </div>
                              <div style={{ ...compactTextStyle, fontSize: 11.5, color: "var(--md-success)", marginTop: 2, fontWeight: 600 }}>
                                Kunci: {q.correctAnswer} · Bobot {q.score || 10} · {q.isActive === false ? "Non-Aktif" : "Aktif"}
                              </div>
                            </div>
                            <div style={{ display: "flex", gap: 6, flexShrink: 0 }}>
                              <button type="button" onClick={() => openPretestModal(mIdx, pIdx)} className="reksa-btn reksa-btn-secondary" style={{ minHeight: 28, padding: "0 9px", fontSize: 11.5 }}>
                                Edit
                              </button>
                              <button type="button" onClick={() => handleRemovePretest(mIdx, pIdx)} className="reksa-btn reksa-btn-danger" style={{ minHeight: 28, padding: "0 9px", fontSize: 11.5 }}>
                                Hapus
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {modal.isOpen && (
        <div
          onClick={closePretestModal}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 2000,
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
              maxWidth: 560,
              maxHeight: "90vh",
              overflowY: "auto",
              background: "var(--md-surface-1)",
              border: "1px solid var(--md-outline-variant)",
              borderRadius: 16,
              boxShadow: "var(--md-shadow-3)",
            }}
          >
            <div style={{ padding: "16px 20px", borderBottom: "1px solid var(--md-outline-variant)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h3 style={{ fontSize: 16, fontWeight: 700, color: "var(--md-on-surface)", margin: 0 }}>
                {modal.pIndex === -1 ? "Tambah Soal Pretest" : "Edit Soal Pretest"}
              </h3>
              <button type="button" onClick={closePretestModal} className="reksa-btn reksa-btn-secondary" style={{ minHeight: 32, fontSize: 12 }}>
                Tutup
              </button>
            </div>

            <div style={{ padding: 20, display: "grid", gap: 14, minWidth: 0 }}>
              <label style={labelStyle}>
                Pertanyaan *
                <textarea
                  value={modal.data.questionText}
                  onChange={(e) => updateModalData("questionText", e.target.value)}
                  className="reksa-input"
                  style={{ minHeight: 80 }}
                  placeholder="Isi soal..."
                />
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {["A", "B", "C", "D"].map((lbl) => (
                  <label key={lbl} style={labelStyle}>
                    Opsi {lbl}
                    <input
                      type="text"
                      value={modal.data.options.find((o: any) => o.label === lbl)?.text || ""}
                      onChange={(e) => updateModalData(`opt-${lbl}`, e.target.value)}
                      className="reksa-input"
                    />
                  </label>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <label style={labelStyle}>
                  Kunci Jawaban
                  <select value={modal.data.correctAnswer} onChange={(e) => updateModalData("correctAnswer", e.target.value)} className="reksa-input">
                    <option value="A">A</option>
                    <option value="B">B</option>
                    <option value="C">C</option>
                    <option value="D">D</option>
                  </select>
                </label>
                <label style={labelStyle}>
                  Bobot Poin
                  <input
                    type="number"
                    min={1}
                    value={modal.data.score || 10}
                    onChange={(e) => updateModalData("score", Number(e.target.value) || 10)}
                    className="reksa-input"
                  />
                </label>
                <label style={{ ...labelStyle, alignContent: "end" }}>
                  <span style={{ display: "inline-flex", gap: 8, alignItems: "center", cursor: "pointer", minHeight: 40 }}>
                    <input
                      type="checkbox"
                      checked={modal.data.isActive !== false}
                      onChange={(e) => updateModalData("isActive", e.target.checked)}
                    />
                    Aktif
                  </span>
                </label>
              </div>

              <div style={{ marginTop: 8, display: "flex", justifyContent: "flex-end", gap: 10 }}>
                <button type="button" onClick={closePretestModal} className="reksa-btn reksa-btn-secondary">
                  Batal
                </button>
                <button type="button" onClick={savePretestModal} className="reksa-btn reksa-btn-primary">
                  Simpan Pretest
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
