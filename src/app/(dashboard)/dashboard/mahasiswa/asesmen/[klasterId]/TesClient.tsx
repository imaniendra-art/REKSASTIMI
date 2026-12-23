"use client";

import React, { useEffect, useState, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { PageHero } from "@/components/dashboard/UIComponents";
import { useFeedback } from "@/components/dashboard/FeedbackProvider";
import { IconAlertTriangle, IconCheckCircle } from "@/components/dashboard/DashboardIcons";
import Link from "next/link";
import { useRouter } from "next/navigation";

type Question = {
  id: string;
  courseId: string;
  type?: string;
  questionText: string;
  options: { label: string; text: string }[];
};

type Matkul = {
  id: string;
  kode: string;
  namaMatkul: string;
};

type TesData = {
  klaster: {
    id: string;
    namaKlaster: string;
    lmsDeskripsi: string;
    kkmScore?: number;
    maxAttempts?: number;
    examDurationMinutes?: number | null;
  };
  matkuls: Matkul[];
  questions: Question[];
  attemptStatus?: string;
  nextAttemptNumber?: number;
};

function formatSeconds(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function TesClient({ klasterId }: { klasterId: string }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { toast, confirm } = useFeedback();
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [remainingSeconds, setRemainingSeconds] = useState<number | null>(null);
  const autoSubmittedRef = useRef(false);

  const { data: tesDataWrapper, isLoading, error } = useQuery({
    queryKey: ["mahasiswa_tes", klasterId],
    queryFn: async () => {
      const res = await fetch(`/api/mahasiswa/asesmen/${klasterId}`);
      if (res.status === 403) {
        const payload = await res.json().catch(() => null);
        throw new Error(payload?.message || "access_denied");
      }
      if (!res.ok) {
        const payload = await res.json().catch(() => null);
        throw new Error(payload?.message || `Gagal memuat soal (HTTP ${res.status})`);
      }
      return res.json() as Promise<{ data: TesData }>;
    },
    retry: false,
  });

  const tesData = tesDataWrapper?.data;
  const attemptNo = tesData?.nextAttemptNumber || 1;
  const draftKey = `reksa-exam-draft-${klasterId}-p${attemptNo}`;

  // Pulihkan draf jawaban dari localStorage
  useEffect(() => {
    if (!tesData) return;
    try {
      const raw = localStorage.getItem(draftKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object") {
          setAnswers(parsed);
        }
      }
    } catch {
      // Abaikan jika storage tidak tersedia
    }
  }, [tesData, draftKey]);

  // Simpan draf otomatis setiap kali jawaban berubah
  useEffect(() => {
    if (!tesData || Object.keys(answers).length === 0) return;
    try {
      localStorage.setItem(draftKey, JSON.stringify(answers));
    } catch {
      // Abaikan jika storage penuh
    }
  }, [answers, tesData, draftKey]);

  const submitMutation = useMutation({
    mutationFn: async (payload: { questionId: string; selectedOption: string }[]) => {
      const res = await fetch(`/api/mahasiswa/asesmen/${klasterId}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answers: payload }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message || "Gagal menyimpan jawaban");
      return json;
    },
    onSuccess: (json) => {
      try {
        localStorage.removeItem(draftKey);
      } catch {
        // Abaikan
      }
      queryClient.invalidateQueries({ queryKey: ["mahasiswa_asesmen"] });
      queryClient.invalidateQueries({ queryKey: ["mahasiswa_tes", klasterId] });
      if (json?.data?.passed) {
        toast.success("Uji kompetensi selesai!");
      } else {
        toast.info("Silakan pelajari kembali materi dan ulangi uji kompetensi.");
      }
      router.push(`/dashboard/mahasiswa/asesmen/${klasterId}/hasil`);
    },
    onError: (err: Error) => {
      toast.error(err.message || "Gagal mengirim jawaban. Silakan coba lagi.");
    },
  });

  // Optional countdown timer
  useEffect(() => {
    if (!tesData?.klaster?.examDurationMinutes || tesData.attemptStatus === "Completed") return;
    const totalSec = tesData.klaster.examDurationMinutes * 60;
    const startKey = `reksa-exam-start-${klasterId}-p${attemptNo}`;
    let startTime = Date.now();
    try {
      const stored = localStorage.getItem(startKey);
      if (stored && Number(stored) > 0) {
        startTime = Number(stored);
      } else {
        localStorage.setItem(startKey, String(startTime));
      }
    } catch {
      // Abaikan
    }

    const tick = () => {
      const elapsed = Math.floor((Date.now() - startTime) / 1000);
      const left = Math.max(0, totalSec - elapsed);
      setRemainingSeconds(left);
      if (left === 0 && !autoSubmittedRef.current && tesData.questions.length > 0) {
        autoSubmittedRef.current = true;
        const payload = tesData.questions.map((q) => ({
          questionId: q.id,
          selectedOption: answers[q.id] || "",
        }));
        submitMutation.mutate(payload);
      }
    };
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tesData?.klaster?.examDurationMinutes, tesData?.attemptStatus, klasterId, attemptNo]);

  const activeQuestion = tesData?.questions[currentQuestionIndex];
  const answeredCount = tesData ? tesData.questions.filter((q) => !!answers[q.id]).length : 0;
  const progressValue = tesData?.questions.length ? Math.round((answeredCount / tesData.questions.length) * 100) : 0;

  const handleSelect = (questionId: string, optionLabel: string) => {
    setAnswers((prev) => ({
      ...prev,
      [questionId]: optionLabel,
    }));
  };

  const handleSubmit = async () => {
    if (!tesData) return;

    const unanswered = tesData.questions.filter((q) => !answers[q.id]);
    const confirmed = await confirm(
      unanswered.length > 0
        ? {
            title: "Masih Ada Soal Belum Dijawab",
            message: `Terdapat ${unanswered.length} soal yang belum Anda jawab. Yakin ingin tetap mengumpulkan sekarang?`,
            confirmLabel: "Ya, Kumpulkan",
            cancelLabel: "Periksa Lagi",
            tone: "warning",
          }
        : {
            title: "Kumpulkan Jawaban Ujian",
            message: "Pastikan seluruh jawaban sudah sesuai sebelum dikirim.",
            confirmLabel: "Kumpulkan Sekarang",
            cancelLabel: "Periksa Lagi",
            tone: "primary",
          }
    );
    if (!confirmed) return;

    const payload = tesData.questions.map((q) => ({
      questionId: q.id,
      selectedOption: answers[q.id] || "",
    }));

    submitMutation.mutate(payload);
  };

  if (error) {
    const message = (error as Error).message;
    const isCompleted = message.includes("sudah menyelesaikan");
    return (
      <div style={{ width: "100%" }}>
        <PageHero tone="primary" title={isCompleted ? "Uji Kompetensi Selesai" : "Ujian Belum Dapat Dibuka"} subtitle="" rightContent={null} />
        <div style={{ padding: 40, textAlign: "center", background: "var(--md-surface-1)", borderRadius: "var(--md-radius-lg)", border: "1px solid var(--md-outline-variant)", marginTop: 24 }}>
          <div style={{ display: "flex", justifyContent: "center", color: isCompleted ? "var(--md-success)" : "var(--md-warning)" }}>
            {isCompleted ? <IconCheckCircle size={38} /> : <IconAlertTriangle size={38} />}
          </div>
          <h3 style={{ marginTop: 12, fontSize: 16, fontWeight: 700, color: "var(--md-on-surface)" }}>
            {isCompleted ? "Anda sudah menyelesaikan uji kompetensi ini" : message}
          </h3>
          <Link href={`/dashboard/mahasiswa/asesmen/${klasterId}`} className="md-btn" style={{ marginTop: 16, display: "inline-flex" }}>
            Kembali ke Materi Pembelajaran
          </Link>
        </div>
      </div>
    );
  }

  if (isLoading || !tesData) {
    return (
      <div style={{ width: "100%" }}>
        <PageHero tone="primary" title="Menyiapkan Soal..." subtitle="" rightContent={null} />
        <div style={{ padding: 40, textAlign: "center", color: "var(--md-on-surface-variant)" }}>
          Menyiapkan soal ujian...
        </div>
      </div>
    );
  }

  if (tesData.attemptStatus === "Completed" || tesData.attemptStatus === "Submitted") {
    return (
      <div style={{ width: "100%" }}>
        <PageHero tone="primary" title="Uji Kompetensi Selesai" subtitle={tesData.klaster.namaKlaster} rightContent={null} />
        <div className="md-card" style={{ padding: "40px 24px", textAlign: "center", marginTop: 24 }}>
          <div style={{ display: "flex", justifyContent: "center", color: "var(--md-success)", marginBottom: 12 }}>
            <IconCheckCircle size={40} />
          </div>
          <h3 style={{ fontSize: 16, fontWeight: 700, color: "var(--md-on-surface)" }}>Uji kompetensi klaster ini telah diselesaikan</h3>
          <p style={{ marginTop: 8, fontSize: 13, color: "var(--md-on-surface-variant)" }}>Lihat nilai akhir atau unduh sertifikat Anda.</p>
          <div style={{ display: "flex", gap: 10, justifyContent: "center", marginTop: 18 }}>
            <Link href={`/dashboard/mahasiswa/asesmen/${klasterId}/hasil`} className="reksa-btn reksa-btn-primary">
              Lihat Hasil & Sertifikat
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (!activeQuestion) {
    return (
      <div style={{ width: "100%" }}>
        <PageHero tone="primary" title="Soal Belum Tersedia" subtitle="" rightContent={null} />
        <div className="md-card" style={{ padding: "40px 24px", textAlign: "center", marginTop: 24 }}>
          <h3 style={{ fontSize: 16, fontWeight: 700, color: "var(--md-on-surface)" }}>Belum ada soal aktif</h3>
          <p style={{ marginTop: 8, fontSize: 13, color: "var(--md-on-surface-variant)" }}>Belum ada soal yang dapat ditampilkan untuk klaster ini.</p>
          <button onClick={() => router.push(`/dashboard/mahasiswa/asesmen/${klasterId}`)} className="reksa-btn reksa-btn-secondary" style={{ marginTop: 16 }}>
            Kembali ke Materi
          </button>
        </div>
      </div>
    );
  }

  const matkul = tesData.matkuls.find((m) => m.id === activeQuestion.courseId);
  const isAnswered = !!answers[activeQuestion.id];
  const totalQ = tesData.questions.length;
  const belum = totalQ - answeredCount;

  return (
    <div style={{ width: "100%" }}>
      <PageHero
        tone="primary"
        title={tesData.klaster.namaKlaster}
        subtitle={`Progress: ${answeredCount} dari ${totalQ} soal terjawab (${progressValue}%)`}
        rightContent={
          <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
            {remainingSeconds !== null && (
              <div style={{ textAlign: "center", background: remainingSeconds < 300 ? "rgba(239,68,68,0.28)" : "rgba(255,255,255,0.16)", border: "1px solid rgba(255,255,255,0.24)", borderRadius: 12, padding: "8px 14px", minWidth: 86 }}>
                <div style={{ fontSize: 11, fontWeight: 600, opacity: 0.85, color: "#fff" }}>SISA WAKTU</div>
                <div style={{ fontSize: 20, fontWeight: 700, lineHeight: 1, color: "#fff", fontVariantNumeric: "tabular-nums" }}>{formatSeconds(remainingSeconds)}</div>
              </div>
            )}
            {[
              { label: "Total", value: totalQ, color: "#fff" },
              { label: "Dijawab", value: answeredCount, color: "#86efac" },
              { label: "Belum", value: belum, color: "#fca5a5" },
            ].map((s) => (
              <div key={s.label} style={{ textAlign: "center", background: "rgba(255,255,255,0.12)", border: "1px solid rgba(255,255,255,0.18)", borderRadius: 12, padding: "8px 16px", minWidth: 72 }}>
                <div style={{ fontSize: 11, fontWeight: 600, textTransform: "uppercase", opacity: 0.85, marginBottom: 4, color: "#fff" }}>{s.label}</div>
                <div style={{ fontSize: 22, fontWeight: 700, lineHeight: 1, color: s.color }}>{s.value}</div>
              </div>
            ))}
          </div>
        }
      />

      <div style={{ marginBottom: 24, background: "var(--md-surface-1)", borderRadius: "var(--md-radius-lg)", border: "1px solid var(--md-outline-variant)", padding: "14px 20px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8, fontSize: 12, fontWeight: 700, color: "var(--md-on-surface-variant)" }}>
          <span>Progress Pengisian (tersimpan otomatis)</span>
          <span style={{ color: "var(--md-primary)" }}>{progressValue}%</span>
        </div>
        <div style={{ height: 8, borderRadius: 99, background: "var(--md-outline-variant)", overflow: "hidden" }}>
          <div style={{ height: "100%", borderRadius: 99, background: "var(--md-primary)", width: `${progressValue}%`, transition: "width 0.4s ease" }} />
        </div>
      </div>

      <div className="exam-grid-layout" style={{ display: "grid", gap: 24, alignItems: "start" }}>
        <style>{`
          .exam-grid-layout { grid-template-columns: 1fr; }
          @media (min-width: 1024px) { .exam-grid-layout { grid-template-columns: minmax(0, 1fr) 340px; } }
        `}</style>

        <div className="md-card" style={{ overflow: "hidden" }}>
          <div style={{ padding: "16px 24px", borderBottom: "1px solid var(--md-outline-variant)", background: "var(--md-surface-2)", display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
            <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 10 }}>
              <span className="md-chip" style={{ fontWeight: 700, fontSize: 13 }}>
                Soal {currentQuestionIndex + 1} dari {totalQ}
              </span>
              <span
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  padding: "4px 10px",
                  borderRadius: 6,
                  fontSize: 12,
                  fontWeight: 700,
                  background: isAnswered ? "var(--md-success-container)" : "var(--md-error-container)",
                  color: isAnswered ? "var(--md-success)" : "var(--md-error)",
                }}
              >
                {isAnswered ? "✓ Terjawab" : "Belum Dijawab"}
              </span>
            </div>
            {matkul && (
              <span style={{ fontSize: 12, fontWeight: 600, color: "var(--md-on-surface-variant)" }}>
                Mata Kuliah: <strong style={{ color: "var(--md-on-surface)" }}>{matkul.namaMatkul}</strong>
              </span>
            )}
          </div>

          <div style={{ padding: "28px 24px 32px" }}>
            <p style={{ fontSize: 18, fontWeight: 700, lineHeight: 1.7, color: "var(--md-on-surface)", marginBottom: 26, maxWidth: 800 }}>
              {activeQuestion.questionText}
            </p>

            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              {activeQuestion.options.map((opt, optIdx) => {
                const letter = opt.label;
                const isSelected = answers[activeQuestion.id] === letter;
                return (
                  <label
                    key={optIdx}
                    style={{
                      display: "flex",
                      alignItems: "flex-start",
                      gap: 14,
                      padding: "16px 20px",
                      minHeight: 60,
                      borderRadius: "var(--md-radius-lg)",
                      border: isSelected ? "2px solid var(--md-primary)" : "1.5px solid var(--md-outline-variant)",
                      background: isSelected ? "var(--md-primary-container)" : "var(--md-surface-1)",
                      cursor: "pointer",
                      transition: "border-color 150ms, background 150ms",
                    }}
                  >
                    <input
                      type="radio"
                      name={`question-${activeQuestion.id}`}
                      checked={isSelected}
                      onChange={() => handleSelect(activeQuestion.id, letter)}
                      style={{ position: "absolute", opacity: 0, width: 0, height: 0 }}
                    />
                    <span
                      style={{
                        width: 36,
                        height: 36,
                        borderRadius: "50%",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontSize: 14,
                        fontWeight: 700,
                        flexShrink: 0,
                        background: isSelected ? "var(--md-primary)" : "var(--md-surface-2)",
                        color: isSelected ? "#fff" : "var(--md-on-surface-variant)",
                        border: isSelected ? "none" : "1px solid var(--md-outline)",
                      }}
                    >
                      {letter}
                    </span>
                    <span style={{ flex: 1, paddingTop: 6, fontSize: 14.5, lineHeight: 1.6, fontWeight: isSelected ? 700 : 500, color: "var(--md-on-surface)" }}>
                      {opt.text}
                    </span>
                  </label>
                );
              })}
            </div>
          </div>

          <div style={{ padding: "16px 24px", borderTop: "1px solid var(--md-outline-variant)", background: "var(--md-surface-2)", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
            <button
              onClick={() => setCurrentQuestionIndex((prev) => Math.max(0, prev - 1))}
              disabled={currentQuestionIndex === 0}
              className="reksa-btn reksa-btn-secondary"
              style={{ opacity: currentQuestionIndex === 0 ? 0.45 : 1 }}
            >
              ← Sebelumnya
            </button>

            {currentQuestionIndex < totalQ - 1 ? (
              <button
                onClick={() => setCurrentQuestionIndex((prev) => Math.min(totalQ - 1, prev + 1))}
                className="reksa-btn reksa-btn-primary"
              >
                Berikutnya →
              </button>
            ) : (
              <button
                onClick={handleSubmit}
                disabled={submitMutation.isPending}
                className="reksa-btn reksa-btn-primary"
                style={{ background: submitMutation.isPending ? "var(--md-outline)" : "var(--md-success)" }}
              >
                {submitMutation.isPending ? "Mengirim..." : "Selesai & Kumpulkan"}
              </button>
            )}
          </div>
        </div>

        <div className="exam-sidebar" style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <style>{`
            @media (min-width: 1024px) { .exam-sidebar { position: sticky; top: 96px; } }
          `}</style>
          <div className="md-card" style={{ padding: 20 }}>
            <h3 style={{ fontSize: 14, fontWeight: 700, color: "var(--md-on-surface)", marginBottom: 14 }}>Ringkasan Ujian</h3>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8, marginBottom: 18 }}>
              {[
                { label: "Total", value: totalQ, bg: "var(--md-surface-2)", color: "var(--md-on-surface)" },
                { label: "Dijawab", value: answeredCount, bg: "var(--md-success-container)", color: "var(--md-success)" },
                { label: "Belum", value: belum, bg: "var(--md-error-container)", color: "var(--md-error)" },
              ].map((s) => (
                <div key={s.label} style={{ textAlign: "center", padding: "10px 6px", borderRadius: "var(--md-radius-md)", background: s.bg }}>
                  <div style={{ fontSize: 20, fontWeight: 700, color: s.color }}>{s.value}</div>
                  <div style={{ fontSize: 11, fontWeight: 700, textTransform: "uppercase", color: s.color }}>{s.label}</div>
                </div>
              ))}
            </div>

            <h4 style={{ fontSize: 12, fontWeight: 700, color: "var(--md-on-surface-variant)", marginBottom: 10 }}>Navigasi Soal</h4>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: 6, marginBottom: 18 }}>
              {tesData.questions.map((q, idx) => {
                const qAnswered = !!answers[q.id];
                const isActive = idx === currentQuestionIndex;
                return (
                  <button
                    key={q.id}
                    onClick={() => setCurrentQuestionIndex(idx)}
                    style={{
                      height: 38,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      borderRadius: "var(--md-radius-sm)",
                      fontSize: 13,
                      fontWeight: 700,
                      cursor: "pointer",
                      border: isActive ? "2px solid var(--md-primary)" : `1px solid ${qAnswered ? "var(--md-success)" : "var(--md-outline-variant)"}`,
                      background: isActive ? "var(--md-primary)" : qAnswered ? "var(--md-success-container)" : "var(--md-surface-1)",
                      color: isActive ? "#fff" : qAnswered ? "var(--md-success)" : "var(--md-on-surface-variant)",
                    }}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>

            <button
              onClick={handleSubmit}
              disabled={submitMutation.isPending}
              className="reksa-btn reksa-btn-primary"
              style={{ width: "100%", height: 42 }}
            >
              {submitMutation.isPending ? "Mengirim..." : "Kumpulkan Jawaban"}
            </button>
          </div>

          <button
            onClick={() => router.push(`/dashboard/mahasiswa/asesmen/${klasterId}`)}
            className="reksa-btn reksa-btn-secondary"
            style={{ width: "100%", height: 40 }}
          >
            Tunda & Kembali ke Materi
          </button>
        </div>
      </div>
    </div>
  );
}
