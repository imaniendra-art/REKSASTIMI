"use client";

import React, { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { getYoutubeEmbedUrl } from "@/lib/youtube";
import { useFeedback } from "@/components/dashboard/FeedbackProvider";
import { IconBarChart, IconCheckCircle, IconFileText } from "@/components/dashboard/DashboardIcons";

type PretestQuestion = {
  id: string;
  questionText: string;
  options: { label: string; text: string }[];
};

type Material = {
  id: string;
  title: string;
  description: string;
  videoUrl: string;
  pdfUrl: string;
  courseCode?: string;
  courseName?: string;
  pretestQuestions: PretestQuestion[];
};

type Progress = {
  materialId: string;
  isWatched: boolean;
  isCompleted: boolean;
  pretestScore?: number;
  pretestAnswers?: any[];
};

export function LearningStepper({
  materials,
  progress,
  klasterId,
  onFinishAll,
  isGlobalCompleted
}: {
  materials: Material[];
  progress: Progress[];
  klasterId: string;
  onFinishAll: () => void;
  isGlobalCompleted?: boolean;
}) {
  const queryClient = useQueryClient();
  const { toast } = useFeedback();
  const [activeMaterialId, setActiveMaterialId] = useState<string | null>(
    materials.find(m => !progress.find(p => p.materialId === m.id)?.isCompleted)?.id || materials[0]?.id || null
  );

  const activeMaterial = materials.find(m => m.id === activeMaterialId);
  const activeProgress = progress.find(p => p.materialId === activeMaterialId);
  const isWatched = activeProgress?.isWatched || false;
  const isCompleted = activeProgress?.isCompleted || false;

  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [showPretest, setShowPretest] = useState(isWatched && !isCompleted);
  // Show success message if completed
  const [showSuccessMessage, setShowSuccessMessage] = useState(isCompleted);
  const [isRetaking, setIsRetaking] = useState(false);

  const hasPretests = (activeMaterial?.pretestQuestions?.length || 0) > 0;
  const activeEmbedUrl = activeMaterial?.videoUrl ? getYoutubeEmbedUrl(activeMaterial.videoUrl) : "";

  const markWatchedMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch(`/api/mahasiswa/asesmen/${klasterId}/pretest`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ materialId: activeMaterialId, isWatched: true })
      });
      if (!res.ok) throw new Error("Gagal menyimpan progres");
      return res.json();
    },
    onSuccess: (json) => {
      queryClient.invalidateQueries({ queryKey: ["mahasiswa_tes", klasterId] });
      if (json?.data?.hasPretests === false || !hasPretests) {
        setShowPretest(false);
        setShowSuccessMessage(true);
        toast.success("Materi ditandai selesai.");
      } else {
        setShowPretest(true);
      }
    },
    onError: (err) => {
      console.error(err);
      toast.error("Error: " + (err as Error).message);
    }
  });

  const submitPretestMutation = useMutation({
    mutationFn: async () => {
      const formattedAnswers = Object.entries(answers).map(([qId, opt]) => ({
        questionId: qId,
        selectedOption: opt
      }));
      const res = await fetch(`/api/mahasiswa/asesmen/${klasterId}/pretest`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ materialId: activeMaterialId, isWatched: true, answers: formattedAnswers })
      });
      if (!res.ok) throw new Error("Gagal mengirim pretest");
      return res.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["mahasiswa_tes", klasterId] });
      setShowPretest(false);
      setShowSuccessMessage(true);
      setIsRetaking(false);
    },
    onError: (err) => {
      console.error(err);
      toast.error("Error: " + (err as Error).message);
    }
  });

  const handleNextMaterial = () => {
    setShowSuccessMessage(false);
    setIsRetaking(false);
    setAnswers({});
    const currentIndex = materials.findIndex(m => m.id === activeMaterialId);
    if (currentIndex < materials.length - 1) {
      const nextId = materials[currentIndex + 1].id;
      setActiveMaterialId(nextId);
      const nextProg = progress.find(p => p.materialId === nextId);
      setShowPretest(nextProg?.isWatched && !nextProg?.isCompleted ? true : false);
      setShowSuccessMessage(nextProg?.isCompleted ? true : false);
    } else {
      onFinishAll();
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const getStatusColor = (m: Material) => {
    const prog = progress.find(p => p.materialId === m.id);
    if (prog?.isCompleted) return "var(--md-success)";
    if (m.id === activeMaterialId) return "var(--md-primary)";
    return "var(--md-outline)";
  };

  if (!activeMaterialId) return null;

  return (
    <div style={{ marginTop: 32 }}>
      {/* Stepper Progress */}
      <div style={{ display: "flex", flexWrap: "wrap", gap: 10, marginBottom: 24, alignItems: "center" }}>
        {materials.map((m, idx) => {
          const prog = progress.find(p => p.materialId === m.id);
          const isCurrent = m.id === activeMaterialId;
          const isClickable = prog?.isWatched ||
                              prog?.isCompleted ||
                              idx === 0 ||
                              progress.find(p => p.materialId === materials[idx - 1].id)?.isCompleted;
          const stepLabel = m.courseCode && m.courseName
            ? `${m.courseCode} · ${m.courseName}`
            : m.courseName || m.title;
          return (
          <div
            key={m.id}
            onClick={() => {
              if (isClickable) {
                setActiveMaterialId(m.id);
                setShowPretest(prog?.isWatched && !prog?.isCompleted ? true : false);
                setShowSuccessMessage(prog?.isCompleted ? true : false);
                setIsRetaking(false);
                setAnswers({});
              }
            }}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
              padding: "7px 12px 7px 8px",
              borderRadius: 999,
              border: `1px solid ${isCurrent ? "var(--md-primary)" : prog?.isCompleted ? "var(--md-success)" : "var(--md-outline-variant)"}`,
              background: isCurrent ? "var(--md-primary-container)" : prog?.isCompleted ? "var(--md-success-container)" : "var(--md-surface-1)",
              opacity: !isClickable && !isCurrent && !prog?.isCompleted ? 0.65 : 1,
              cursor: isClickable ? "pointer" : "not-allowed",
              transition: "all 150ms ease",
            }}
          >
            <div style={{
              width: 24, height: 24, borderRadius: "50%",
              background: getStatusColor(m), color: getStatusColor(m) === "var(--md-outline)" ? "var(--md-on-surface-variant)" : "#fff",
              display: "flex", alignItems: "center", justifyContent: "center",
              fontSize: 12, fontWeight: 700, flexShrink: 0,
            }}>
              {prog?.isCompleted ? "✓" : (idx + 1)}
            </div>
            <span style={{ fontSize: 12.5, fontWeight: 700, color: isCurrent || prog?.isCompleted ? "var(--md-on-surface)" : "var(--md-on-surface-variant)", whiteSpace: "nowrap" }}>
              {stepLabel}
            </span>
          </div>
        )})}
      </div>

      {/* Main Content Area */}
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,2fr)_minmax(360px,1fr)] gap-6 items-start">

        {/* Kolom Kiri: Video & Deskripsi */}
        <div style={{ background: "var(--md-surface-2)", border: "1px solid var(--md-outline-variant)", borderRadius: 12, overflow: "hidden" }}>
          {activeEmbedUrl ? (
            <iframe
              src={activeEmbedUrl}
              title={activeMaterial?.title || "Video Pembelajaran"}
              className="w-full aspect-video border-b"
              frameBorder="0"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              referrerPolicy="strict-origin-when-cross-origin"
              allowFullScreen
              style={{ display: "block", background: "#000", width: "100%", aspectRatio: "16/9", border: "none" }}
            />
          ) : (
            <div className="w-full aspect-video flex items-center justify-center" style={{ width: "100%", aspectRatio: "16/9", display: "flex", alignItems: "center", justifyContent: "center", background: "var(--md-surface-2)", color: "var(--md-on-surface-variant)", fontSize: 14 }}>
              Video pembelajaran belum tersedia.
            </div>
          )}
          <div style={{ padding: 24 }}>
            <h3 style={{ fontSize: 20, fontWeight: 700, marginBottom: 8 }}>{activeMaterial?.title}</h3>
            <p style={{ color: "var(--md-on-surface-variant)", fontSize: 14, lineHeight: 1.6, whiteSpace: "pre-wrap" }}>
              {activeMaterial?.description || "Tidak ada deskripsi."}
            </p>
          </div>

          {/* A. Modul Pembelajaran (Dipindah ke bawah video) */}
          <div style={{ padding: "0 24px 24px 24px", borderTop: "1px solid var(--md-outline-variant)", paddingTop: 20, marginTop: 4 }}>
            <h4 style={{ fontSize: 16, fontWeight: 700, marginBottom: 8 }}>Modul Pembelajaran</h4>
            <p style={{ fontSize: 13, color: "var(--md-on-surface-variant)", marginBottom: 16 }}>
              Mahasiswa dapat membaca modul sambil menonton video.
            </p>
            {activeMaterial?.pdfUrl ? (
              <div style={{ display: "flex", gap: 16 }}>
                <a
                  href={activeMaterial.pdfUrl}
                  target="_blank"
                  rel="noreferrer"
                  style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 8, padding: "10px 16px", background: "var(--md-surface-1)", color: "var(--md-on-surface)", borderRadius: 8, fontSize: 14, fontWeight: 700, textDecoration: "none", border: "1px solid var(--md-outline-variant)" }}
                >
                  <IconFileText size={16} />
                  <span>Baca / Download Modul</span>
                </a>
              </div>
            ) : (
              <div style={{ fontSize: 13, color: "var(--md-on-surface-variant)", fontStyle: "italic" }}>
                Modul PDF belum tersedia.
              </div>
            )}
          </div>
        </div>

        {/* Kolom Kanan: Aksi Pretest */}
        <div className="flex flex-col gap-6" style={{ display: "flex", flexDirection: "column", gap: 24 }}>

          {/* B. Card Aksi Pretest */}
          <div style={{ background: "var(--md-surface-1)", border: "1px solid var(--md-outline-variant)", borderRadius: 12, padding: 24 }}>
            <h4 style={{ fontSize: 16, fontWeight: 700, marginBottom: 12 }}>
              Soal Pretest ({activeMaterial?.courseName || "Materi Umum"})
            </h4>
            <p style={{ fontSize: 13, color: "var(--md-on-surface-variant)", marginBottom: 16, lineHeight: 1.5 }}>
              Pahami video pembelajaran dan modul pembelajaran secara saksama, lalu kerjakan soal pretest berikut. Jawaban yang telah dikirim tidak dapat diubah lagi.
            </p>

            {(showSuccessMessage || isCompleted) && !isRetaking ? (
              <div style={{ textAlign: "center", padding: "16px 0" }}>
                <div style={{ display: "flex", justifyContent: "center", marginBottom: 10, color: hasPretests ? "var(--md-primary)" : "var(--md-success)" }}>
                  {hasPretests ? <IconBarChart size={34} /> : <IconCheckCircle size={34} />}
                </div>
                {hasPretests ? (
                  <>
                    <h3 style={{ fontSize: 18, fontWeight: 700, marginBottom: 8 }}>
                      Nilai Pretest Anda: {activeProgress?.pretestScore !== undefined ? activeProgress.pretestScore : "?"}
                    </h3>
                    <p style={{ color: "var(--md-on-surface-variant)", fontSize: 14, marginBottom: 16 }}>
                      Jawaban benar: {activeProgress?.pretestAnswers?.filter((a: any) => a.isCorrect).length || 0} dari {activeMaterial?.pretestQuestions?.length || 0} soal
                    </p>
                    <div style={{ padding: "12px 16px", borderRadius: 8, background: activeProgress?.pretestScore !== undefined && activeProgress.pretestScore >= 80 ? "var(--md-success-container)" : activeProgress?.pretestScore !== undefined && activeProgress.pretestScore >= 60 ? "var(--md-warning-container)" : "var(--md-error-container)", marginBottom: 20 }}>
                      <p style={{ color: activeProgress?.pretestScore !== undefined && activeProgress.pretestScore >= 80 ? "var(--md-success)" : activeProgress?.pretestScore !== undefined && activeProgress.pretestScore >= 60 ? "var(--md-warning)" : "var(--md-error)", fontWeight: 700, fontSize: 14, lineHeight: 1.5, margin: 0 }}>
                        {activeProgress?.pretestScore !== undefined && activeProgress.pretestScore >= 80
                          ? "Sangat baik. Anda dapat melanjutkan ke materi berikutnya."
                          : activeProgress?.pretestScore !== undefined && activeProgress.pretestScore >= 60
                            ? "Cukup baik. Anda dapat melanjutkan, namun disarankan menonton ulang materi."
                            : "Perlu penguatan. Silakan menonton ulang video atau membaca modul sebelum melanjutkan."}
                      </p>
                    </div>
                  </>
                ) : (
                  <>
                    <h3 style={{ fontSize: 18, fontWeight: 700, marginBottom: 8, color: "var(--md-success)" }}>
                      Materi Selesai Dipelajari
                    </h3>
                    <p style={{ color: "var(--md-on-surface-variant)", fontSize: 13.5, marginBottom: 20 }}>
                      Unit ini tidak memiliki latihan pretest. Silakan lanjutkan ke tahap berikutnya.
                    </p>
                  </>
                )}

                <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                  {materials.findIndex(m => m.id === activeMaterialId) === materials.length - 1 ? (
                    <>
                      <div style={{ padding: "16px", background: "var(--md-success-container)", border: "1px solid var(--md-success)", borderRadius: 8, marginBottom: 8, textAlign: "center" }}>
                        <div style={{ display: "flex", justifyContent: "center", marginBottom: 6, color: "var(--md-success)" }}>
                          <IconCheckCircle size={24} />
                        </div>
                        <p style={{ fontWeight: 700, color: "var(--md-success)", fontSize: 14, margin: 0 }}>Semua Materi & Pretest Selesai!</p>
                      </div>
                      <button 
                        onClick={() => { 
                          setActiveMaterialId(materials[0].id);
                          const firstProg = progress.find(p => p.materialId === materials[0].id);
                          setShowPretest(firstProg?.isWatched && !firstProg?.isCompleted ? true : false);
                          setShowSuccessMessage(firstProg?.isCompleted ? true : false);
                          window.scrollTo({ top: 0, behavior: "smooth" });
                        }}
                        style={{ background: "var(--md-surface-2)", color: "var(--md-on-surface)", border: "1px solid var(--md-outline-variant)", padding: "10px 20px", borderRadius: 8, fontWeight: 700, cursor: "pointer", width: "100%" }}
                      >
                        Tinjau Ulang Materi
                      </button>
                      {!isGlobalCompleted && materials.every(m => progress.find(p => p.materialId === m.id)?.isCompleted) && (
                        <a 
                          href={`/dashboard/mahasiswa/asesmen/${klasterId}/ujian`}
                          style={{ background: "var(--md-primary)", color: "var(--md-on-primary)", border: "none", padding: "10px 20px", borderRadius: 10, fontWeight: 700, cursor: "pointer", width: "100%", textDecoration: "none", display: "inline-block" }}
                        >
                          Lanjut ke Ujian Kompetensi
                        </a>
                      )}
                    </>
                  ) : (
                    <>
                      <button 
                        onClick={() => { window.scrollTo({ top: 0, behavior: "smooth" }); }}
                        style={{ background: "var(--md-surface-2)", color: "var(--md-on-surface)", border: "1px solid var(--md-outline-variant)", padding: "10px 20px", borderRadius: 8, fontWeight: 700, cursor: "pointer", width: "100%" }}
                      >
                        Tonton Ulang Materi
                      </button>
                      <button 
                        onClick={handleNextMaterial}
                        style={{ background: "var(--md-primary)", color: "var(--md-on-primary)", border: "none", padding: "10px 20px", borderRadius: 10, fontWeight: 700, cursor: "pointer", width: "100%" }}
                      >
                        Lanjut ke Materi Berikutnya
                      </button>
                    </>
                  )}
                  {hasPretests && activeProgress?.pretestScore !== undefined && activeProgress.pretestScore < 100 && (
                    <button
                      onClick={() => {
                        setIsRetaking(true);
                        setAnswers({});
                      }}
                      style={{ background: "var(--md-warning-container)", color: "var(--md-warning)", border: "1px solid var(--md-warning)", padding: "10px 20px", borderRadius: 8, fontWeight: 700, cursor: "pointer", width: "100%" }}
                    >
                      Ulangi Pretest
                    </button>
                  )}
                </div>
              </div>
            ) : showPretest || isRetaking ? (
              <div style={{ display: "grid", gap: 20 }}>
                {activeMaterial?.pretestQuestions?.length === 0 ? (
                  <div style={{ textAlign: "center", color: "var(--md-on-surface-variant)", fontSize: 14 }}>Tidak ada pretest untuk materi ini.</div>
                ) : (
                  <div style={{ display: "grid", gap: 20 }}>
                    {activeMaterial?.pretestQuestions?.map((q, idx) => (
                      <div key={q.id} style={{ background: "var(--md-surface-2)", border: "1px solid var(--md-outline-variant)", padding: 16, borderRadius: 12 }}>
                        <p style={{ fontWeight: 700, fontSize: 14, color: "var(--md-on-surface)", marginBottom: 12 }}>{idx + 1}. {q.questionText}</p>
                        <div style={{ display: "grid", gap: 8 }}>
                          {q.options.map((opt) => (
                            <label key={opt.label} style={{ display: "flex", gap: 10, alignItems: "flex-start", cursor: "pointer", padding: "10px 12px", border: "1px solid var(--md-outline-variant)", borderRadius: 8, background: answers[q.id] === opt.label ? "var(--md-primary-container)" : "var(--md-surface-1)", borderColor: answers[q.id] === opt.label ? "var(--md-primary)" : "var(--md-outline-variant)", color: "var(--md-on-surface)" }}>
                              <input
                                type="radio"
                                name={q.id}
                                value={opt.label}
                                checked={answers[q.id] === opt.label}
                                onChange={() => setAnswers(prev => ({ ...prev, [q.id]: opt.label }))}
                                style={{ marginTop: 2 }}
                              />
                              <span style={{ fontSize: 13 }}>{opt.label}. {opt.text}</span>
                            </label>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <button
                  onClick={() => submitPretestMutation.mutate()}
                  disabled={submitPretestMutation.isPending || ((activeMaterial?.pretestQuestions?.length || 0) > 0 && Object.keys(answers).length < (activeMaterial?.pretestQuestions?.length || 0))}
                  style={{ background: "var(--md-primary)", color: "var(--md-on-primary)", border: "none", padding: "12px", borderRadius: 10, fontWeight: 700, cursor: "pointer", opacity: submitPretestMutation.isPending || ((activeMaterial?.pretestQuestions?.length || 0) > 0 && Object.keys(answers).length < (activeMaterial?.pretestQuestions?.length || 0)) ? 0.5 : 1, width: "100%", marginTop: 8 }}
                >
                  {submitPretestMutation.isPending ? "Menyimpan..." : "Submit Pretest"}
                </button>
              </div>
            ) : (
              <div>
                <p style={{ fontSize: 13, color: "var(--md-on-surface-variant)", marginBottom: 16 }}>
                  Silakan tonton video pembelajaran dan baca modul pembelajaran terlebih dahulu sebelum mengerjakan pretest.
                </p>
                <button
                  onClick={() => markWatchedMutation.mutate()}
                  disabled={markWatchedMutation.isPending}
                  style={{ background: "var(--md-primary)", color: "var(--md-on-primary)", border: "none", padding: "12px", borderRadius: 10, fontWeight: 700, fontSize: 14, cursor: "pointer", width: "100%" }}
                >
                  {markWatchedMutation.isPending
                    ? "Memproses..."
                    : hasPretests
                      ? "Saya sudah mempelajari, lanjut pretest"
                      : "Tandai selesai & lanjutkan"}
                </button>
              </div>
            )}
          </div>

        </div>
      </div>
    </div>
  );
}
