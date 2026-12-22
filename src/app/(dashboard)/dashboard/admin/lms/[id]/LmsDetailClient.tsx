"use client";

import React, { useState, useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertNotice, PageHero } from "@/components/dashboard/UIComponents";
import { LearningMaterialEditor } from "./LearningMaterialEditor";
import { normalizeYoutubeUrl } from "@/lib/youtube";

type Matkul = { id: string; kode: string; namaMatkul: string; sks: number; semester: number };

type LearningMaterial = {
  _id?: string;
  title: string;
  description: string;
  videoUrl: string;
  pdfUrl: string;
  courseId: string;
  courseName: string;
  order: number;
  isActive: boolean;
  pretestQuestions: {
    _id?: string;
    questionText: string;
    options: { label: string; text: string }[];
    correctAnswer: string;
    score: number;
    order: number;
    isActive: boolean;
  }[];
};

type Klaster = {
  id: string;
  namaKlaster: string;
  deskripsi: string;
  lmsDeskripsi: string;
  lmsVideos: string[];
  lmsDocuments: { title: string; url: string }[];
  learningMaterials: LearningMaterial[];
  matkuls: Matkul[];
};

type Option = { label: string; text: string };

type AssessmentQuestion = {
  id: string;
  type: string;
  questionText: string;
  options: Option[];
  correctAnswer?: string;
  order: number;
  isActive: boolean;
  course: { id: string; kode: string; namaMatkul: string } | null;
};

function StatusBadge({ active }: { active: boolean }) {
  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        borderRadius: 6,
        padding: "3px 8px",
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

export function LmsDetailClient({ moduleId }: { moduleId: string }) {
  const queryClient = useQueryClient();
  const [showModal, setShowModal] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const [lmsDeskripsi, setLmsDeskripsi] = useState("");
  const [lmsVideos, setLmsVideos] = useState<string[]>([]);
  const [lmsDocuments, setLmsDocuments] = useState<{ title: string; url: string }[]>([]);
  const [learningMaterials, setLearningMaterials] = useState<LearningMaterial[]>([]);

  const [formData, setFormData] = useState({
    courseId: "",
    type: "MULTIPLE_CHOICE",
    questionText: "",
    optionA: "",
    optionB: "",
    optionC: "",
    optionD: "",
    correctAnswer: "A",
    isActive: true,
  });

  const { data: klasterData } = useQuery({
    queryKey: ["assessment_klaster", moduleId],
    queryFn: async () => {
      const res = await fetch(`/api/admin/asesmen/${moduleId}`);
      if (!res.ok) throw new Error("Failed to fetch klaster");
      return res.json() as Promise<{ data: Klaster }>;
    },
  });

  const { data: questionsData, isLoading } = useQuery({
    queryKey: ["assessment_questions", moduleId],
    queryFn: async () => {
      const res = await fetch(`/api/admin/asesmen/${moduleId}/questions`);
      if (!res.ok) throw new Error("Failed to fetch questions");
      return res.json() as Promise<{ data: AssessmentQuestion[] }>;
    },
  });

  const klaster = klasterData?.data;
  const questions = questionsData?.data || [];

  useEffect(() => {
    if (klaster) {
      setLmsDeskripsi(klaster.lmsDeskripsi || "");
      setLmsVideos(klaster.lmsVideos?.length ? klaster.lmsVideos : [""]);
      setLmsDocuments(klaster.lmsDocuments?.length ? klaster.lmsDocuments : [{ title: "", url: "" }]);
      setLearningMaterials(klaster.learningMaterials || []);
    }
  }, [klaster]);

  const updateLmsMutation = useMutation({
    mutationFn: async () => {
      for (const m of learningMaterials) {
        if (m.videoUrl && m.videoUrl.trim() !== "") {
          const normalized = normalizeYoutubeUrl(m.videoUrl);
          if (!normalized) {
            throw new Error(
              `Link video YouTube tidak valid pada materi "${m.title || "Tanpa Judul"}". Tempel link YouTube dari tombol Share atau link watch YouTube.`
            );
          }
        }
      }

      const res = await fetch(`/api/admin/asesmen/${moduleId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lmsDeskripsi,
          lmsVideos: [],
          lmsDocuments: [],
          learningMaterials: learningMaterials.map((m) => ({
            ...m,
            videoUrl: m.videoUrl && m.videoUrl.trim() !== "" ? normalizeYoutubeUrl(m.videoUrl) : "",
            courseId: m.courseId === "" ? null : m.courseId,
          })),
        }),
      });
      if (!res.ok) throw new Error("Gagal menyimpan pengaturan LMS");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["assessment_klaster", moduleId] });
      setNotice({ type: "success", text: "Pengaturan LMS berhasil disimpan." });
    },
    onError: (err) => setNotice({ type: "error", text: err.message }),
  });

  const createQuestionMutation = useMutation({
    mutationFn: async (data: typeof formData) => {
      const payload = {
        course: data.courseId || undefined,
        questionText: data.questionText,
        type: data.type,
        options:
          data.type === "MULTIPLE_CHOICE"
            ? [
                { label: "A", text: data.optionA },
                { label: "B", text: data.optionB },
                { label: "C", text: data.optionC },
                { label: "D", text: data.optionD },
              ]
            : [],
        correctAnswer: data.type === "MULTIPLE_CHOICE" ? data.correctAnswer : undefined,
        isActive: data.isActive,
      };

      const res = await fetch(`/api/admin/asesmen/${moduleId}/questions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.message || "Gagal menambah pertanyaan");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["assessment_questions", moduleId] });
      setNotice({ type: "success", text: "Pertanyaan berhasil ditambahkan." });
      closeModal();
    },
    onError: (err) => setNotice({ type: "error", text: err.message }),
  });

  const updateQuestionMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<typeof formData> }) => {
      const payload: any = { ...data, course: data.courseId || undefined };
      if (data.type === "MULTIPLE_CHOICE") {
        payload.options = [
          { label: "A", text: data.optionA },
          { label: "B", text: data.optionB },
          { label: "C", text: data.optionC },
          { label: "D", text: data.optionD },
        ];
      }

      const res = await fetch(`/api/admin/asesmen/questions/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.message || "Gagal mengubah pertanyaan");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["assessment_questions", moduleId] });
      setNotice({ type: "success", text: "Pertanyaan berhasil diperbarui." });
      closeModal();
    },
    onError: (err) => setNotice({ type: "error", text: err.message }),
  });

  const toggleActiveMutation = useMutation({
    mutationFn: async ({ id, isActive }: { id: string; isActive: boolean }) => {
      const res = await fetch(`/api/admin/asesmen/questions/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive }),
      });
      if (!res.ok) throw new Error("Gagal mengubah status pertanyaan");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["assessment_questions", moduleId] });
    },
  });

  const openModal = (q?: AssessmentQuestion) => {
    setNotice(null);
    if (q) {
      setEditId(q.id);
      setFormData({
        courseId: q.course?.id || "",
        type: q.type || "MULTIPLE_CHOICE",
        questionText: q.questionText,
        optionA: q.options?.find((o) => o.label === "A")?.text || "",
        optionB: q.options?.find((o) => o.label === "B")?.text || "",
        optionC: q.options?.find((o) => o.label === "C")?.text || "",
        optionD: q.options?.find((o) => o.label === "D")?.text || "",
        correctAnswer: q.correctAnswer || "A",
        isActive: q.isActive,
      });
    } else {
      setEditId(null);
      setFormData({
        courseId: klaster?.matkuls?.[0]?.id || "",
        type: "MULTIPLE_CHOICE",
        questionText: "",
        optionA: "",
        optionB: "",
        optionC: "",
        optionD: "",
        correctAnswer: "A",
        isActive: true,
      });
    }
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditId(null);
  };

  const handleSubmitQuestion = (e: React.FormEvent) => {
    e.preventDefault();
    if (editId) updateQuestionMutation.mutate({ id: editId, data: formData });
    else createQuestionMutation.mutate(formData);
  };

  return (
    <div style={{ width: "100%" }}>
      <PageHero
        title={klaster?.namaKlaster || "Memuat..."}
        subtitle={`${klaster?.learningMaterials?.filter((m: any) => m.isActive && m.videoUrl && m.videoUrl.trim() !== "").length || 0} Video Pembelajaran · ${klaster?.learningMaterials?.reduce((sum: number, m: any) => sum + (m.isActive ? (m.pretestQuestions?.length || 0) : 0), 0)} Soal Pretest · ${questions.filter((q: any) => q.type === "MULTIPLE_CHOICE").length} Soal Ujian Akhir`}
      />

      {notice && <AlertNotice tone={notice.type} message={notice.text} />}

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 480px), 1fr))", gap: 20, alignItems: "start", paddingBottom: 40 }}>
        {/* LMS Settings */}
        <div className="md-card" style={{ padding: 20, borderRadius: 14, minWidth: 0 }}>
          <h2 style={{ fontSize: 15.5, fontWeight: 700, color: "var(--md-on-surface)", marginBottom: 14 }}>
            Materi Pembelajaran (LMS)
          </h2>

          <div style={{ display: "grid", gap: 16 }}>
            <label style={{ display: "grid", gap: 6, fontSize: 12.5, fontWeight: 600, color: "var(--md-on-surface-variant)" }}>
              Deskripsi Pengantar Klaster Modul
              <textarea
                value={lmsDeskripsi}
                onChange={(e) => setLmsDeskripsi(e.target.value)}
                className="reksa-input"
                style={{ minHeight: 90 }}
                placeholder="Deskripsi singkat yang akan dibaca mahasiswa sebelum asesmen..."
              />
            </label>

            <LearningMaterialEditor
              materials={learningMaterials}
              onChange={setLearningMaterials}
              matkuls={klaster?.matkuls || []}
            />
          </div>

          <div style={{ marginTop: 20, display: "flex", justifyContent: "flex-end" }}>
            <button
              type="button"
              onClick={() => updateLmsMutation.mutate()}
              disabled={updateLmsMutation.isPending}
              className="reksa-btn reksa-btn-primary"
            >
              {updateLmsMutation.isPending ? "Menyimpan..." : "Simpan Pengaturan LMS"}
            </button>
          </div>
        </div>

        {/* Soal Asesmen */}
        <div className="md-card" style={{ overflow: "hidden", borderRadius: 14, minWidth: 0 }}>
          <div
            style={{
              padding: "18px 20px",
              borderBottom: "1px solid var(--md-outline-variant)",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: 12,
              flexWrap: "wrap",
            }}
          >
            <div>
              <h2 style={{ fontSize: 15.5, fontWeight: 700, color: "var(--md-on-surface)", margin: 0 }}>
                Bank Soal Asesmen
              </h2>
              <p style={{ margin: "2px 0 0 0", fontSize: 12.5, color: "var(--md-on-surface-variant)" }}>
                Daftar pertanyaan terkait mata kuliah pada klaster ini.
              </p>
            </div>
            <button type="button" onClick={() => openModal()} className="reksa-btn reksa-btn-primary" style={{ minHeight: 34, fontSize: 12.5 }}>
              + Tambah Soal
            </button>
          </div>

          <div style={{ background: "var(--md-surface-2)", padding: 14, display: "grid", gap: 12 }}>
            {isLoading ? (
              <div style={{ padding: 28, textAlign: "center", color: "var(--md-on-surface-variant)" }}>Memuat data...</div>
            ) : questions.length === 0 ? (
              <div style={{ padding: 28, textAlign: "center", color: "var(--md-on-surface-variant)" }}>Belum ada soal asesmen di klaster ini.</div>
            ) : (
              questions.map((q, index) => (
                <div
                  key={q.id}
                  style={{
                    background: "var(--md-surface-1)",
                    border: "1px solid var(--md-outline-variant)",
                    borderRadius: 12,
                    padding: 16,
                    display: "flex",
                    gap: 12,
                  }}
                >
                  <div
                    style={{
                      width: 28,
                      height: 28,
                      borderRadius: 8,
                      background: "var(--md-surface-2)",
                      color: "var(--md-on-surface-variant)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: 12.5,
                      fontWeight: 700,
                      flexShrink: 0,
                    }}
                  >
                    {index + 1}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 10, marginBottom: 10, flexWrap: "wrap" }}>
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontSize: 11, fontWeight: 700, color: "var(--md-primary)", marginBottom: 3, textTransform: "uppercase", letterSpacing: "0.04em" }}>
                          {q.course ? `${q.course.kode} - ${q.course.namaMatkul}` : "Umum"} · {q.type === "MULTIPLE_CHOICE" ? "PILIHAN GANDA" : "ESSAI"}
                        </div>
                        <h4 style={{ fontSize: 14, fontWeight: 600, color: "var(--md-on-surface)", margin: 0 }}>{q.questionText}</h4>
                        <div style={{ marginTop: 6 }}>
                          <StatusBadge active={q.isActive} />
                        </div>
                      </div>
                      <div style={{ display: "flex", gap: 6, flexShrink: 0 }}>
                        <button
                          type="button"
                          onClick={() => toggleActiveMutation.mutate({ id: q.id, isActive: !q.isActive })}
                          className="reksa-btn reksa-btn-secondary"
                          style={{ minHeight: 30, padding: "0 10px", fontSize: 11.5 }}
                        >
                          {q.isActive ? "Nonaktifkan" : "Aktifkan"}
                        </button>
                        <button
                          type="button"
                          onClick={() => openModal(q)}
                          className="reksa-btn reksa-btn-secondary"
                          style={{ minHeight: 30, padding: "0 10px", fontSize: 11.5 }}
                        >
                          Edit
                        </button>
                      </div>
                    </div>

                    {q.type === "MULTIPLE_CHOICE" && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {q.options.map((opt) => {
                          const isCorrect = q.correctAnswer === opt.label;
                          return (
                            <div
                              key={opt.label}
                              style={{
                                padding: "7px 10px",
                                borderRadius: 8,
                                border: `1px solid ${isCorrect ? "var(--md-success)" : "var(--md-outline-variant)"}`,
                                background: isCorrect ? "var(--md-success-container)" : "var(--md-surface-2)",
                                fontSize: 12.5,
                                display: "flex",
                                gap: 6,
                              }}
                            >
                              <strong style={{ color: isCorrect ? "var(--md-success)" : "var(--md-on-surface-variant)" }}>
                                {opt.label}.
                              </strong>
                              <span style={{ color: "var(--md-on-surface)" }}>{opt.text}</span>
                              {isCorrect && (
                                <span style={{ marginLeft: "auto", fontSize: 10, fontWeight: 700, color: "var(--md-success)", textTransform: "uppercase" }}>
                                  Benar
                                </span>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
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
              maxWidth: 600,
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
                {editId ? "Edit Soal" : "Tambah Soal"}
              </h3>
              <button type="button" onClick={closeModal} className="reksa-btn reksa-btn-secondary" style={{ minHeight: 32, fontSize: 12 }}>
                Tutup
              </button>
            </div>

            <form onSubmit={handleSubmitQuestion} style={{ padding: 20 }}>
              <div style={{ display: "grid", gap: 14 }}>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label style={{ display: "grid", gap: 6, fontSize: 12.5, fontWeight: 600, color: "var(--md-on-surface-variant)" }}>
                    Mata Kuliah Terkait
                    <select required value={formData.courseId} onChange={(e) => setFormData({ ...formData, courseId: e.target.value })} className="reksa-input">
                      <option value="" disabled>Pilih Mata Kuliah...</option>
                      {klaster?.matkuls?.map((mk) => (
                        <option key={mk.id} value={mk.id}>{mk.kode} - {mk.namaMatkul}</option>
                      ))}
                    </select>
                  </label>

                  <label style={{ display: "grid", gap: 6, fontSize: 12.5, fontWeight: 600, color: "var(--md-on-surface-variant)" }}>
                    Model Evaluasi
                    <select required value={formData.type} onChange={(e) => setFormData({ ...formData, type: e.target.value })} className="reksa-input">
                      <option value="MULTIPLE_CHOICE">Pilihan Ganda</option>
                      <option value="ESSAY">Essai</option>
                    </select>
                  </label>
                </div>

                <label style={{ display: "grid", gap: 6, fontSize: 12.5, fontWeight: 600, color: "var(--md-on-surface-variant)" }}>
                  Pertanyaan *
                  <textarea
                    required
                    value={formData.questionText}
                    onChange={(e) => setFormData({ ...formData, questionText: e.target.value })}
                    className="reksa-input"
                    style={{ minHeight: 80 }}
                    placeholder="Masukkan isi pertanyaan di sini..."
                  />
                </label>

                {formData.type === "MULTIPLE_CHOICE" && (
                  <>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <label style={{ display: "grid", gap: 6, fontSize: 12.5, fontWeight: 600, color: "var(--md-on-surface-variant)" }}>
                        Opsi A *
                        <input type="text" required value={formData.optionA} onChange={(e) => setFormData({ ...formData, optionA: e.target.value })} className="reksa-input" />
                      </label>
                      <label style={{ display: "grid", gap: 6, fontSize: 12.5, fontWeight: 600, color: "var(--md-on-surface-variant)" }}>
                        Opsi B *
                        <input type="text" required value={formData.optionB} onChange={(e) => setFormData({ ...formData, optionB: e.target.value })} className="reksa-input" />
                      </label>
                      <label style={{ display: "grid", gap: 6, fontSize: 12.5, fontWeight: 600, color: "var(--md-on-surface-variant)" }}>
                        Opsi C *
                        <input type="text" required value={formData.optionC} onChange={(e) => setFormData({ ...formData, optionC: e.target.value })} className="reksa-input" />
                      </label>
                      <label style={{ display: "grid", gap: 6, fontSize: 12.5, fontWeight: 600, color: "var(--md-on-surface-variant)" }}>
                        Opsi D *
                        <input type="text" required value={formData.optionD} onChange={(e) => setFormData({ ...formData, optionD: e.target.value })} className="reksa-input" />
                      </label>
                    </div>

                    <label style={{ display: "grid", gap: 6, fontSize: 12.5, fontWeight: 600, color: "var(--md-on-surface-variant)" }}>
                      Jawaban Benar *
                      <select value={formData.correctAnswer} onChange={(e) => setFormData({ ...formData, correctAnswer: e.target.value })} className="reksa-input">
                        <option value="A">Opsi A</option>
                        <option value="B">Opsi B</option>
                        <option value="C">Opsi C</option>
                        <option value="D">Opsi D</option>
                      </select>
                    </label>
                  </>
                )}
              </div>

              <div style={{ marginTop: 22, display: "flex", justifyContent: "flex-end", gap: 10 }}>
                <button type="button" onClick={closeModal} className="reksa-btn reksa-btn-secondary">
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={createQuestionMutation.isPending || updateQuestionMutation.isPending}
                  className="reksa-btn reksa-btn-primary"
                >
                  {createQuestionMutation.isPending || updateQuestionMutation.isPending ? "Menyimpan..." : "Simpan Soal"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
