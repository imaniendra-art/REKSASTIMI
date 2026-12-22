"use client";

import React, { useState } from "react";
import { useFeedback } from "@/components/dashboard/FeedbackProvider";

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
  matkuls: { id: string; kode: string; namaMatkul: string }[];
}) {
  const { confirm } = useFeedback();
  const [expandedIndex, setExpandedIndex] = useState<number | null>(null);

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
      courseId: "",
      courseName: "",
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
    }
    onChange(newMaterials);
  };

  const handleRemoveMaterial = async (index: number) => {
    const ok = await confirm({
      title: "Hapus Materi?",
      message: "Hapus materi ini beserta seluruh soal pretest di dalamnya?",
      confirmLabel: "Hapus",
      tone: "danger",
    });
    if (ok) {
      onChange(materials.filter((_, i) => i !== index));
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
    const newMaterials = [...materials];
    const { mIndex, pIndex, data } = modal;
    if (pIndex === -1) {
      data.order = newMaterials[mIndex].pretestQuestions.length + 1;
      newMaterials[mIndex].pretestQuestions.push(data);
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
          Alur Materi & Pretest
        </h3>
        <button type="button" onClick={handleAddMaterial} className="reksa-btn reksa-btn-primary" style={{ minHeight: 32, padding: "0 12px", fontSize: 12 }}>
          + Tambah Materi
        </button>
      </div>

      {materials.length === 0 && (
        <div
          style={{
            padding: 20,
            textAlign: "center",
            background: "var(--md-surface-2)",
            borderRadius: 12,
            border: "1px dashed var(--md-outline)",
            color: "var(--md-on-surface-variant)",
            fontSize: 13,
          }}
        >
          Belum ada materi pembelajaran terstruktur.
        </div>
      )}

      <div style={{ display: "grid", gap: 12, minWidth: 0 }}>
        {materials.map((m, mIdx) => (
          <div
            key={mIdx}
            style={{
              background: "var(--md-surface-2)",
              border: "1px solid var(--md-outline-variant)",
              borderRadius: 12,
              overflow: "hidden",
              minWidth: 0,
            }}
          >
            <div
              style={{
                padding: "12px 16px",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: 12,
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
                    background: "var(--md-primary)",
                    color: "var(--md-on-primary)",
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
                    {m.title || "Materi Tanpa Judul"}
                  </strong>
                  <div style={{ ...compactTextStyle, fontSize: 11.5, color: "var(--md-on-surface-variant)", marginTop: 1 }}>
                    {m.pretestQuestions?.length || 0} Soal Pretest · {m.courseName || "Tanpa Matkul"}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleRemoveMaterial(mIdx);
                }}
                className="reksa-btn reksa-btn-danger"
                style={{ minHeight: 28, padding: "0 9px", fontSize: 11.5 }}
              >
                Hapus
              </button>
            </div>

            {expandedIndex === mIdx && (
              <div style={{ padding: 16, borderTop: "1px solid var(--md-outline-variant)", display: "grid", gap: 14, minWidth: 0 }}>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label style={labelStyle}>
                    Judul Materi *
                    <input type="text" value={m.title} onChange={(e) => handleUpdateMaterial(mIdx, "title", e.target.value)} className="reksa-input" />
                  </label>
                  <label style={labelStyle}>
                    Terkait Mata Kuliah
                    <select value={m.courseId || ""} onChange={(e) => handleUpdateMaterial(mIdx, "courseId", e.target.value)} className="reksa-input">
                      <option value="">Tidak Spesifik</option>
                      {matkuls.map((mk) => (
                        <option key={mk.id} value={mk.id}>{mk.kode} - {mk.namaMatkul}</option>
                      ))}
                    </select>
                  </label>
                </div>

                <label style={labelStyle}>
                  Link Video YouTube
                  <input
                    type="text"
                    value={m.videoUrl}
                    onChange={(e) => handleUpdateMaterial(mIdx, "videoUrl", e.target.value)}
                    className="reksa-input"
                    placeholder="https://youtu.be/VIDEO_ID atau https://www.youtube.com/watch?v=VIDEO_ID"
                  />
                  <span style={{ fontSize: 11, fontWeight: 500, color: "var(--md-on-surface-variant)" }}>
                    Tempel link YouTube biasa. Sistem otomatis mengubahnya menjadi format embed.
                  </span>
                </label>

                <label style={labelStyle}>
                  Dokumen Pembelajaran (Tautan URL PDF)
                  <input
                    type="text"
                    value={m.pdfUrl || ""}
                    onChange={(e) => handleUpdateMaterial(mIdx, "pdfUrl", e.target.value)}
                    className="reksa-input"
                    placeholder="https://drive.google.com/..."
                  />
                </label>

                <div style={{ marginTop: 4, borderTop: "1px dashed var(--md-outline)", paddingTop: 14, minWidth: 0 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, marginBottom: 10 }}>
                    <h4 style={{ fontSize: 13.5, fontWeight: 700, color: "var(--md-on-surface)", margin: 0 }}>
                      Soal Pretest (Latihan)
                    </h4>
                    <button type="button" onClick={() => openPretestModal(mIdx)} className="reksa-btn reksa-btn-secondary" style={{ minHeight: 28, padding: "0 10px", fontSize: 11.5 }}>
                      + Tambah Soal
                    </button>
                  </div>

                  {m.pretestQuestions.length === 0 ? (
                    <div
                      style={{
                        padding: 14,
                        textAlign: "center",
                        color: "var(--md-on-surface-variant)",
                        fontSize: 12.5,
                        border: "1px dashed var(--md-outline)",
                        borderRadius: 10,
                      }}
                    >
                      Belum ada soal pretest
                    </div>
                  ) : (
                    <div style={{ display: "grid", gap: 8, minWidth: 0 }}>
                      {m.pretestQuestions.map((q: any, pIdx: number) => (
                        <div
                          key={pIdx}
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
                              Jawaban: {q.correctAnswer} - {q.options.find((o: any) => o.label === q.correctAnswer)?.text || "?"}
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
        ))}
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
            <div
              style={{
                padding: "16px 20px",
                borderBottom: "1px solid var(--md-outline-variant)",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                position: "sticky",
                top: 0,
                background: "var(--md-surface-1)",
                zIndex: 10,
              }}
            >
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

              <label style={labelStyle}>
                Kunci Jawaban
                <select value={modal.data.correctAnswer} onChange={(e) => updateModalData("correctAnswer", e.target.value)} className="reksa-input" style={{ width: 120 }}>
                  <option value="A">A</option>
                  <option value="B">B</option>
                  <option value="C">C</option>
                  <option value="D">D</option>
                </select>
              </label>

              <div style={{ marginTop: 8, display: "flex", justifyContent: "flex-end", gap: 10 }}>
                <button type="button" onClick={closePretestModal} className="reksa-btn reksa-btn-secondary">
                  Batal
                </button>
                <button type="button" onClick={savePretestModal} className="reksa-btn reksa-btn-primary">
                  Simpan Soal
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
