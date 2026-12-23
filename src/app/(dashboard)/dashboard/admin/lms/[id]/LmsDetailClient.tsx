"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertNotice, PageHero } from "@/components/dashboard/UIComponents";
import { useFeedback } from "@/components/dashboard/FeedbackProvider";
import { LearningMaterialEditor, type MatkulWithCpmk } from "./LearningMaterialEditor";
import { normalizeYoutubeUrl } from "@/lib/youtube";
import { STIMI_GRADE_SCALE } from "@/lib/grading";

type KlasterDetail = {
  id: string;
  namaKlaster: string;
  deskripsi: string;
  lmsDeskripsi: string;
  kkmScore: number;
  maxAttempts: number;
  examDurationMinutes: number | null;
  learningMaterials: any[];
  matkuls: MatkulWithCpmk[];
};

type Option = { label: string; text: string };

type AssessmentQuestion = {
  id: string;
  type: string;
  questionText: string;
  options: Option[];
  correctAnswer?: string;
  score: number;
  order: number;
  isActive: boolean;
  course: { id: string; kode: string; namaMatkul: string } | null;
  cpmks?: { id: string; nomorUrut: number; deskripsiCpmk: string }[];
};

type TabKey = "materi" | "soal" | "pengaturan";

export function LmsDetailClient({
  moduleId,
  basePath = "/dashboard/admin/lms",
}: {
  moduleId: string;
  basePath?: string;
}) {
  const queryClient = useQueryClient();
  const { confirm, toast } = useFeedback();

  const [activeTab, setActiveTab] = useState<TabKey>("materi");
  const [showModal, setShowModal] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Filter bank soal
  const [courseFilter, setCourseFilter] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [importingCsv, setImportingCsv] = useState(false);

  // State Klaster LMS
  const [lmsDeskripsi, setLmsDeskripsi] = useState("");
  const [learningMaterials, setLearningMaterials] = useState<any[]>([]);
  const [kkmScore, setKkmScore] = useState(70);
  const [maxAttempts, setMaxAttempts] = useState(2);
  const [examDurationMinutes, setExamDurationMinutes] = useState<string>("");

  const [formData, setFormData] = useState({
    courseId: "",
    cpmkIds: [] as string[],
    questionText: "",
    optionA: "",
    optionB: "",
    optionC: "",
    optionD: "",
    correctAnswer: "A",
    score: 10,
    order: 0,
    isActive: true,
  });

  const { data: klasterData } = useQuery({
    queryKey: ["assessment_klaster", moduleId],
    queryFn: async () => {
      const res = await fetch(`/api/admin/asesmen/${moduleId}`);
      if (!res.ok) throw new Error("Failed to fetch klaster");
      return res.json() as Promise<{ data: KlasterDetail }>;
    },
  });

  const { data: questionsData, isLoading, error: questionsError } = useQuery({
    queryKey: ["assessment_questions", moduleId],
    queryFn: async () => {
      const res = await fetch(`/api/admin/asesmen/${moduleId}/questions`);
      if (!res.ok) {
        const err = await res.json().catch(() => null);
        throw new Error(err?.message || "Gagal memuat daftar soal");
      }
      return res.json() as Promise<{ data: AssessmentQuestion[] }>;
    },
  });

  const klaster = klasterData?.data;
  const questions = questionsData?.data || [];

  useEffect(() => {
    if (klaster) {
      setLmsDeskripsi(klaster.lmsDeskripsi || "");
      setLearningMaterials(klaster.learningMaterials || []);
      setKkmScore(klaster.kkmScore ?? 70);
      setMaxAttempts(klaster.maxAttempts ?? 2);
      setExamDurationMinutes(klaster.examDurationMinutes ? String(klaster.examDurationMinutes) : "");
    }
  }, [klaster]);

  const updateLmsMutation = useMutation({
    mutationFn: async () => {
      for (const m of learningMaterials) {
        if (m.videoUrl && m.videoUrl.trim() !== "") {
          const normalized = normalizeYoutubeUrl(m.videoUrl);
          if (!normalized) {
            throw new Error(
              `Link video YouTube tidak valid pada materi "${m.title || "Tanpa Judul"}".`
            );
          }
        }
      }

      const res = await fetch(`/api/admin/asesmen/${moduleId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lmsDeskripsi,
          kkmScore: Number(kkmScore),
          maxAttempts: Number(maxAttempts),
          examDurationMinutes: examDurationMinutes.trim() ? Number(examDurationMinutes) : null,
          learningMaterials: learningMaterials.map((m, idx) => ({
            ...m,
            order: idx + 1,
            videoUrl: m.videoUrl && m.videoUrl.trim() !== "" ? normalizeYoutubeUrl(m.videoUrl) : "",
            courseId: m.courseId === "" ? null : m.courseId,
          })),
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message || "Gagal menyimpan pengaturan LMS");
      return json;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["assessment_klaster", moduleId] });
      queryClient.invalidateQueries({ queryKey: ["assessment_klasters"] });
      setNotice({ type: "success", text: "Pengaturan & materi LMS berhasil disimpan." });
      toast.success("Pengaturan LMS berhasil disimpan.");
    },
    onError: (err: Error) => setNotice({ type: "error", text: err.message }),
  });

  const createQuestionMutation = useMutation({
    mutationFn: async (data: typeof formData) => {
      const res = await fetch(`/api/admin/asesmen/${moduleId}/questions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          course: data.courseId || undefined,
          cpmkIds: data.cpmkIds,
          questionText: data.questionText,
          type: "MULTIPLE_CHOICE",
          options: [
            { label: "A", text: data.optionA },
            { label: "B", text: data.optionB },
            { label: "C", text: data.optionC },
            { label: "D", text: data.optionD },
          ],
          correctAnswer: data.correctAnswer,
          score: Number(data.score) || 10,
          order: Number(data.order) || 0,
          isActive: data.isActive,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message || "Gagal menambah soal");
      return json;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["assessment_questions", moduleId] });
      queryClient.invalidateQueries({ queryKey: ["assessment_klasters"] });
      toast.success("Soal berhasil ditambahkan.");
      closeModal();
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const updateQuestionMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: typeof formData }) => {
      const res = await fetch(`/api/admin/asesmen/questions/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          course: data.courseId || undefined,
          cpmkIds: data.cpmkIds,
          questionText: data.questionText,
          type: "MULTIPLE_CHOICE",
          options: [
            { label: "A", text: data.optionA },
            { label: "B", text: data.optionB },
            { label: "C", text: data.optionC },
            { label: "D", text: data.optionD },
          ],
          correctAnswer: data.correctAnswer,
          score: Number(data.score) || 10,
          order: Number(data.order) || 0,
          isActive: data.isActive,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message || "Gagal mengubah soal");
      return json;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["assessment_questions", moduleId] });
      queryClient.invalidateQueries({ queryKey: ["assessment_klasters"] });
      toast.success("Soal berhasil diperbarui.");
      closeModal();
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const toggleActiveMutation = useMutation({
    mutationFn: async ({ id, isActive }: { id: string; isActive: boolean }) => {
      const res = await fetch(`/api/admin/asesmen/questions/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive }),
      });
      if (!res.ok) throw new Error("Gagal mengubah status soal");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["assessment_questions", moduleId] });
      queryClient.invalidateQueries({ queryKey: ["assessment_klasters"] });
    },
  });

  const deleteQuestionMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/admin/asesmen/questions/${id}?klasterId=${moduleId}`, {
        method: "DELETE",
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message || "Gagal menghapus soal");
      return json;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["assessment_questions", moduleId] });
      queryClient.invalidateQueries({ queryKey: ["assessment_klasters"] });
      toast.success("Soal berhasil dihapus.");
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const handleImportCsv = async (file: File | null) => {
    if (!file) return;
    setImportingCsv(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch(`/api/admin/asesmen/${moduleId}/questions/import`, {
        method: "POST",
        body: fd,
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message || "Gagal mengimpor CSV");
      queryClient.invalidateQueries({ queryKey: ["assessment_questions", moduleId] });
      queryClient.invalidateQueries({ queryKey: ["assessment_klasters"] });
      toast.success(json.message);
      if (json.data?.errors?.length) {
        setNotice({
          type: "error",
          text: `${json.data.insertedCount} masuk, ${json.data.skippedCount} dilewati: ${json.data.errors.slice(0, 3).join(" | ")}`,
        });
      }
    } catch (err: any) {
      toast.error(err.message || "Gagal mengimpor CSV.");
    } finally {
      setImportingCsv(false);
    }
  };

  const openModal = (q?: AssessmentQuestion) => {
    setNotice(null);
    if (q) {
      setEditId(q.id);
      setFormData({
        courseId: q.course?.id || "",
        cpmkIds: (q.cpmks || []).map((c) => c.id),
        questionText: q.questionText,
        optionA: q.options?.find((o) => o.label === "A")?.text || "",
        optionB: q.options?.find((o) => o.label === "B")?.text || "",
        optionC: q.options?.find((o) => o.label === "C")?.text || "",
        optionD: q.options?.find((o) => o.label === "D")?.text || "",
        correctAnswer: q.correctAnswer || "A",
        score: q.score || 10,
        order: q.order || 0,
        isActive: q.isActive,
      });
    } else {
      setEditId(null);
      setFormData({
        courseId: courseFilter || klaster?.matkuls?.[0]?.id || "",
        cpmkIds: [],
        questionText: "",
        optionA: "",
        optionB: "",
        optionC: "",
        optionD: "",
        correctAnswer: "A",
        score: 10,
        order: questions.length + 1,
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

  const filteredQuestions = questions.filter((q) => {
    if (courseFilter && q.course?.id !== courseFilter) return false;
    if (searchQuery.trim()) {
      const needle = searchQuery.toLowerCase();
      return (
        q.questionText.toLowerCase().includes(needle) ||
        (q.course?.namaMatkul || "").toLowerCase().includes(needle) ||
        (q.course?.kode || "").toLowerCase().includes(needle)
      );
    }
    return true;
  });

  const pgQuestions = questions.filter((q) => q.type === "MULTIPLE_CHOICE" && q.isActive);
  const selectedFormMatkul = klaster?.matkuls?.find((m) => m.id === formData.courseId);

  return (
    <div style={{ width: "100%", paddingBottom: 40 }}>
      <PageHero
        title={klaster?.namaKlaster || "Memuat..."}
        subtitle={`${learningMaterials.filter((m) => m.isActive !== false).length} Materi Aktif · ${pgQuestions.length} Soal PG Aktif · KKM ${kkmScore} · Maks. ${maxAttempts} Percobaan`}
        rightContent={
          <Link href={basePath} className="reksa-btn reksa-btn-secondary">
            ← Kembali ke Daftar
          </Link>
        }
      />

      {notice && <AlertNotice tone={notice.type} message={notice.text} />}

      {/* Tab Bar */}
      <div style={{ display: "flex", gap: 8, marginBottom: 18, flexWrap: "wrap" }}>
        {[
          { key: "materi", label: `1. Ringkasan & Materi (${learningMaterials.length})` },
          { key: "soal", label: `2. Bank Soal PG (${pgQuestions.length})` },
          { key: "pengaturan", label: "3. Pengaturan Ujian & Skala Nilai" },
        ].map((tab) => {
          const active = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key as TabKey)}
              className={`reksa-btn ${active ? "reksa-btn-primary" : "reksa-btn-secondary"}`}
              style={{ minHeight: 38, fontSize: 13 }}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: MATERI */}
      {activeTab === "materi" && (
        <div className="md-card" style={{ padding: 22, borderRadius: 14 }}>
          <h2 style={{ fontSize: 16, fontWeight: 700, color: "var(--md-on-surface)", marginBottom: 14 }}>
            Deskripsi Pengantar & Unit Materi Pembelajaran
          </h2>
          <div style={{ display: "grid", gap: 18 }}>
            <label style={{ display: "grid", gap: 6, fontSize: 12.5, fontWeight: 600, color: "var(--md-on-surface-variant)" }}>
              Deskripsi Pengantar Klaster Modul
              <textarea
                value={lmsDeskripsi}
                onChange={(e) => setLmsDeskripsi(e.target.value)}
                className="reksa-input"
                style={{ minHeight: 100 }}
                placeholder="Gambaran umum kompetensi yang diujikan pada klaster ini..."
              />
            </label>

            <LearningMaterialEditor
              materials={learningMaterials}
              onChange={setLearningMaterials}
              matkuls={klaster?.matkuls || []}
            />
          </div>

          <div style={{ marginTop: 22, display: "flex", justifyContent: "flex-end" }}>
            <button
              type="button"
              onClick={() => updateLmsMutation.mutate()}
              disabled={updateLmsMutation.isPending}
              className="reksa-btn reksa-btn-primary"
            >
              {updateLmsMutation.isPending ? "Menyimpan..." : "Simpan Materi & Deskripsi"}
            </button>
          </div>
        </div>
      )}

      {/* TAB 2: BANK SOAL PG */}
      {activeTab === "soal" && (
        <div className="md-card" style={{ overflow: "hidden", borderRadius: 14 }}>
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
              <h2 style={{ fontSize: 16, fontWeight: 700, color: "var(--md-on-surface)", margin: 0 }}>
                Bank Soal Ujian Akhir (Pilihan Ganda)
              </h2>
              <p style={{ margin: "2px 0 0 0", fontSize: 12.5, color: "var(--md-on-surface-variant)" }}>
                Seluruh soal PG aktif otomatis digunakan & dinilai berbobot. Soal essai lama diabaikan dari perhitungan nilai.
              </p>
            </div>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <a
                href={`/api/admin/asesmen/${moduleId}/questions/import`}
                className="reksa-btn reksa-btn-secondary"
                style={{ minHeight: 34, fontSize: 12 }}
              >
                Unduh Template CSV
              </a>
              <label className="reksa-btn reksa-btn-secondary" style={{ minHeight: 34, fontSize: 12, cursor: importingCsv ? "not-allowed" : "pointer" }}>
                {importingCsv ? "Mengimpor..." : "Import CSV"}
                <input
                  type="file"
                  accept=".csv,text/csv"
                  disabled={importingCsv}
                  style={{ display: "none" }}
                  onChange={(e) => {
                    const f = e.target.files?.[0] || null;
                    void handleImportCsv(f);
                    e.target.value = "";
                  }}
                />
              </label>
              <button type="button" onClick={() => openModal()} className="reksa-btn reksa-btn-primary" style={{ minHeight: 34, fontSize: 12.5 }}>
                + Tambah Soal PG
              </button>
            </div>
          </div>

          {/* Ringkasan kelengkapan per matkul */}
          {klaster?.matkuls && klaster.matkuls.length > 0 && (
            <div style={{ padding: "12px 20px", borderBottom: "1px solid var(--md-outline-variant)", display: "flex", gap: 8, flexWrap: "wrap", background: "var(--md-surface-2)" }}>
              {klaster.matkuls.map((mk) => {
                const cnt = pgQuestions.filter((q) => q.course?.id === mk.id).length;
                const ok = cnt >= 3;
                return (
                  <button
                    key={mk.id}
                    type="button"
                    onClick={() => setCourseFilter(courseFilter === mk.id ? "" : mk.id)}
                    style={{
                      padding: "4px 10px",
                      borderRadius: 99,
                      border: `1px solid ${courseFilter === mk.id ? "var(--md-primary)" : ok ? "var(--md-success)" : "var(--md-warning)"}`,
                      background: ok ? "var(--md-success-container)" : "var(--md-warning-container)",
                      color: ok ? "var(--md-success)" : "var(--md-warning)",
                      fontSize: 11.5,
                      fontWeight: 700,
                      cursor: "pointer",
                    }}
                  >
                    {mk.kode}: {cnt} PG {ok ? "✓" : "(<3)"}
                  </button>
                );
              })}
            </div>
          )}

          {/* Search & Filter */}
          <div style={{ padding: "12px 20px", display: "flex", gap: 10, flexWrap: "wrap", borderBottom: "1px solid var(--md-outline-variant)" }}>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari teks soal atau mata kuliah..."
              className="reksa-input"
              style={{ flex: 1, minWidth: 220 }}
            />
            <select
              value={courseFilter}
              onChange={(e) => setCourseFilter(e.target.value)}
              className="reksa-input"
              style={{ width: 260 }}
            >
              <option value="">Semua Mata Kuliah</option>
              {klaster?.matkuls?.map((mk) => (
                <option key={mk.id} value={mk.id}>
                  {mk.kode} - {mk.namaMatkul}
                </option>
              ))}
            </select>
          </div>

          <div style={{ background: "var(--md-surface-2)", padding: 14, display: "grid", gap: 12 }}>
            {isLoading ? (
              <div style={{ padding: 28, textAlign: "center", color: "var(--md-on-surface-variant)" }}>Memuat soal...</div>
            ) : questionsError ? (
              <div style={{ padding: 28, textAlign: "center", color: "var(--md-error)", fontWeight: 600 }}>
                Gagal memuat bank soal: {(questionsError as Error).message}
              </div>
            ) : filteredQuestions.length === 0 ? (
              <div style={{ padding: 28, textAlign: "center", color: "var(--md-on-surface-variant)" }}>
                Belum ada soal yang cocok. Tambah manual atau gunakan fitur <strong>Import CSV</strong>.
              </div>
            ) : (
              filteredQuestions.map((q, index) => {
                const isEssayLegacy = q.type === "ESSAY";
                return (
                  <div
                    key={q.id}
                    style={{
                      background: "var(--md-surface-1)",
                      border: "1px solid var(--md-outline-variant)",
                      borderRadius: 12,
                      padding: 16,
                      display: "flex",
                      gap: 12,
                      opacity: q.isActive ? 1 : 0.65,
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
                            {q.course ? `${q.course.kode} - ${q.course.namaMatkul}` : "Umum"} ·{" "}
                            {isEssayLegacy ? "ESSAI (Arsip — tidak dinilai)" : `PILIHAN GANDA · Bobot ${q.score || 10}`}
                          </div>
                          <h4 style={{ fontSize: 14, fontWeight: 600, color: "var(--md-on-surface)", margin: 0 }}>
                            {q.questionText}
                          </h4>
                          {q.cpmks && q.cpmks.length > 0 && (
                            <div style={{ marginTop: 4, fontSize: 11.5, color: "var(--md-on-surface-variant)" }}>
                              CPMK: {q.cpmks.map((c) => `CPMK ${c.nomorUrut}`).join(", ")}
                            </div>
                          )}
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
                          {!isEssayLegacy && (
                            <button
                              type="button"
                              onClick={() => openModal(q)}
                              className="reksa-btn reksa-btn-secondary"
                              style={{ minHeight: 30, padding: "0 10px", fontSize: 11.5 }}
                            >
                              Edit
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={async () => {
                              const ok = await confirm({
                                title: "Hapus Soal?",
                                message: "Soal akan dihapus permanen dari bank soal klaster ini.",
                                confirmLabel: "Hapus",
                                tone: "danger",
                              });
                              if (ok) deleteQuestionMutation.mutate(q.id);
                            }}
                            className="reksa-btn reksa-btn-danger"
                            style={{ minHeight: 30, padding: "0 10px", fontSize: 11.5 }}
                          >
                            Hapus
                          </button>
                        </div>
                      </div>

                      {!isEssayLegacy && (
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
                                    Kunci
                                  </span>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* TAB 3: PENGATURAN */}
      {activeTab === "pengaturan" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
          <div className="md-card" style={{ padding: 22, borderRadius: 14 }}>
            <h2 style={{ fontSize: 16, fontWeight: 700, color: "var(--md-on-surface)", marginBottom: 14 }}>
              Aturan Ujian Klaster
            </h2>
            <div style={{ display: "grid", gap: 14 }}>
              <label style={{ display: "grid", gap: 6, fontSize: 12.5, fontWeight: 600, color: "var(--md-on-surface-variant)" }}>
                Batas Nilai Lulus / KKM (0–100)
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={kkmScore}
                  onChange={(e) => setKkmScore(Number(e.target.value))}
                  className="reksa-input"
                />
              </label>

              <label style={{ display: "grid", gap: 6, fontSize: 12.5, fontWeight: 600, color: "var(--md-on-surface-variant)" }}>
                Maksimal Percobaan Ujian
                <input
                  type="number"
                  min={1}
                  max={5}
                  value={maxAttempts}
                  onChange={(e) => setMaxAttempts(Number(e.target.value))}
                  className="reksa-input"
                />
                <span style={{ fontSize: 11.5, fontWeight: 500, color: "var(--md-on-surface-variant)" }}>
                  Default 2: Percobaan 1 dinilai murni. Bila belum lulus, Percobaan 2 otomatis memakai standar deterministik dan tetap tercatat di halaman Monitoring.
                </span>
              </label>

              <label style={{ display: "grid", gap: 6, fontSize: 12.5, fontWeight: 600, color: "var(--md-on-surface-variant)" }}>
                Durasi Ujian dalam Menit (Kosongkan jika tanpa batas waktu)
                <input
                  type="number"
                  min={1}
                  max={360}
                  value={examDurationMinutes}
                  onChange={(e) => setExamDurationMinutes(e.target.value)}
                  className="reksa-input"
                  placeholder="Tanpa timer"
                />
              </label>

              <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 8 }}>
                <button
                  type="button"
                  onClick={() => updateLmsMutation.mutate()}
                  disabled={updateLmsMutation.isPending}
                  className="reksa-btn reksa-btn-primary"
                >
                  {updateLmsMutation.isPending ? "Menyimpan..." : "Simpan Pengaturan"}
                </button>
              </div>
            </div>
          </div>

          <div className="md-card" style={{ padding: 22, borderRadius: 14 }}>
            <h2 style={{ fontSize: 16, fontWeight: 700, color: "var(--md-on-surface)", marginBottom: 6 }}>
              Skala Nilai Resmi STIMI YAPMI
            </h2>
            <p style={{ fontSize: 12.5, color: "var(--md-on-surface-variant)", marginBottom: 14 }}>
              Konversi huruf diterapkan konsisten dari satu sumber resmi (selaras dengan SIRESTI).
            </p>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
              <thead>
                <tr style={{ background: "var(--md-surface-2)", borderBottom: "1px solid var(--md-outline-variant)" }}>
                  <th style={{ padding: "8px 12px", textAlign: "left" }}>Huruf</th>
                  <th style={{ padding: "8px 12px", textAlign: "left" }}>Rentang Skor</th>
                  <th style={{ padding: "8px 12px", textAlign: "right" }}>Bobot</th>
                </tr>
              </thead>
              <tbody>
                {STIMI_GRADE_SCALE.map((row) => (
                  <tr key={row.huruf} style={{ borderBottom: "1px solid var(--md-outline-variant)" }}>
                    <td style={{ padding: "7px 12px", fontWeight: 700 }}>{row.huruf}</td>
                    <td style={{ padding: "7px 12px", fontVariantNumeric: "tabular-nums" }}>{row.min} – {row.max}</td>
                    <td style={{ padding: "7px 12px", textAlign: "right", fontVariantNumeric: "tabular-nums" }}>{row.bobot.toFixed(1)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* MODAL TAMBAH / EDIT SOAL PG */}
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
              maxWidth: 640,
              maxHeight: "90vh",
              overflowY: "auto",
              background: "var(--md-surface-1)",
              border: "1px solid var(--md-outline-variant)",
              borderRadius: 16,
              boxShadow: "var(--md-shadow-3)",
            }}
          >
            <div style={{ padding: "16px 20px", borderBottom: "1px solid var(--md-outline-variant)", display: "flex", justifyContent: "space-between", alignItems: "center", position: "sticky", top: 0, background: "var(--md-surface-1)", zIndex: 10 }}>
              <h3 style={{ fontSize: 16, fontWeight: 700, color: "var(--md-on-surface)", margin: 0 }}>
                {editId ? "Edit Soal Pilihan Ganda" : "Tambah Soal Pilihan Ganda"}
              </h3>
              <button type="button" onClick={closeModal} className="reksa-btn reksa-btn-secondary" style={{ minHeight: 32, fontSize: 12 }}>
                Tutup
              </button>
            </div>

            <form onSubmit={handleSubmitQuestion} style={{ padding: 20 }}>
              <div style={{ display: "grid", gap: 14 }}>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <label style={{ display: "grid", gap: 6, fontSize: 12.5, fontWeight: 600, color: "var(--md-on-surface-variant)", gridColumn: "span 2 / span 2" }}>
                    Mata Kuliah Terkait *
                    <select
                      required
                      value={formData.courseId}
                      onChange={(e) => setFormData({ ...formData, courseId: e.target.value, cpmkIds: [] })}
                      className="reksa-input"
                    >
                      <option value="" disabled>Pilih Mata Kuliah...</option>
                      {klaster?.matkuls?.map((mk) => (
                        <option key={mk.id} value={mk.id}>{mk.kode} - {mk.namaMatkul}</option>
                      ))}
                    </select>
                  </label>

                  <label style={{ display: "grid", gap: 6, fontSize: 12.5, fontWeight: 600, color: "var(--md-on-surface-variant)" }}>
                    Bobot Poin
                    <input
                      type="number"
                      min={1}
                      value={formData.score}
                      onChange={(e) => setFormData({ ...formData, score: Number(e.target.value) || 10 })}
                      className="reksa-input"
                    />
                  </label>
                </div>

                {selectedFormMatkul?.cpmks && selectedFormMatkul.cpmks.length > 0 && (
                  <div style={{ display: "grid", gap: 6 }}>
                    <span style={{ fontSize: 12.5, fontWeight: 600, color: "var(--md-on-surface-variant)" }}>
                      Pemetaan CPMK (Opsional)
                    </span>
                    <div style={{ display: "grid", gap: 6, maxHeight: 140, overflowY: "auto", padding: 10, borderRadius: 10, background: "var(--md-surface-2)", border: "1px solid var(--md-outline-variant)" }}>
                      {selectedFormMatkul.cpmks.map((c) => {
                        const checked = formData.cpmkIds.includes(c.id);
                        return (
                          <label key={c.id} style={{ display: "flex", gap: 8, alignItems: "flex-start", fontSize: 12, color: "var(--md-on-surface)", cursor: "pointer" }}>
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() =>
                                setFormData((prev) => ({
                                  ...prev,
                                  cpmkIds: checked
                                    ? prev.cpmkIds.filter((id) => id !== c.id)
                                    : [...prev.cpmkIds, c.id],
                                }))
                              }
                              style={{ marginTop: 2 }}
                            />
                            <span><strong>CPMK {c.nomorUrut}:</strong> {c.deskripsiCpmk}</span>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                )}

                <label style={{ display: "grid", gap: 6, fontSize: 12.5, fontWeight: 600, color: "var(--md-on-surface-variant)" }}>
                  Pertanyaan *
                  <textarea
                    required
                    value={formData.questionText}
                    onChange={(e) => setFormData({ ...formData, questionText: e.target.value })}
                    className="reksa-input"
                    style={{ minHeight: 84 }}
                    placeholder="Masukkan pertanyaan..."
                  />
                </label>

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

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label style={{ display: "grid", gap: 6, fontSize: 12.5, fontWeight: 600, color: "var(--md-on-surface-variant)" }}>
                    Jawaban Benar *
                    <select value={formData.correctAnswer} onChange={(e) => setFormData({ ...formData, correctAnswer: e.target.value })} className="reksa-input">
                      <option value="A">Opsi A</option>
                      <option value="B">Opsi B</option>
                      <option value="C">Opsi C</option>
                      <option value="D">Opsi D</option>
                    </select>
                  </label>
                  <label style={{ display: "grid", gap: 6, fontSize: 12.5, fontWeight: 600, color: "var(--md-on-surface-variant)" }}>
                    Urutan Tampil
                    <input
                      type="number"
                      min={0}
                      value={formData.order}
                      onChange={(e) => setFormData({ ...formData, order: Number(e.target.value) || 0 })}
                      className="reksa-input"
                    />
                  </label>
                </div>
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
