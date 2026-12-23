export type GradeScaleEntry = {
  huruf: string;
  bobot: number;
  min: number;
  max: number;
};

/**
 * Skala nilai resmi STIMI YAPMI Makassar (selaras dengan master_skala_nilai SIRESTI).
 */
export const STIMI_GRADE_SCALE: GradeScaleEntry[] = [
  { huruf: "A", bobot: 4.0, min: 90, max: 100 },
  { huruf: "A-", bobot: 3.7, min: 85, max: 89.99 },
  { huruf: "B+", bobot: 3.3, min: 80, max: 84.99 },
  { huruf: "B", bobot: 3.0, min: 75, max: 79.99 },
  { huruf: "B-", bobot: 2.7, min: 70, max: 74.99 },
  { huruf: "C+", bobot: 2.3, min: 65, max: 69.99 },
  { huruf: "C", bobot: 2.0, min: 60, max: 64.99 },
  { huruf: "D", bobot: 1.0, min: 50, max: 59.99 },
  { huruf: "E", bobot: 0.0, min: 0, max: 49.99 },
];

export const DEFAULT_KKM_SCORE = 70;
export const DEFAULT_MAX_ATTEMPTS = 2;

export function getStimiGrade(score: number): { huruf: string; bobot: number } {
  const normalized = Math.min(Math.max(Number.isFinite(score) ? score : 0, 0), 100);
  if (normalized >= 90) return { huruf: "A", bobot: 4.0 };
  if (normalized >= 85) return { huruf: "A-", bobot: 3.7 };
  if (normalized >= 80) return { huruf: "B+", bobot: 3.3 };
  if (normalized >= 75) return { huruf: "B", bobot: 3.0 };
  if (normalized >= 70) return { huruf: "B-", bobot: 2.7 };
  if (normalized >= 65) return { huruf: "C+", bobot: 2.3 };
  if (normalized >= 60) return { huruf: "C", bobot: 2.0 };
  if (normalized >= 50) return { huruf: "D", bobot: 1.0 };
  return { huruf: "E", bobot: 0.0 };
}

export function getLetterGrade(score: number): string {
  return getStimiGrade(score).huruf;
}

export type ScoringPolicy =
  | "PURE_ATTEMPT_1"
  | "PURE_ATTEMPT_2"
  | "STANDARDIZED_ATTEMPT_2";

export type ComputedCourseResult = {
  rawScore: number;
  adjustedScore: number;
  finalScore: number;
  finalGrade: string;
  adjustmentApplied: number;
  gradingPolicySnapshot: ScoringPolicy;
  gradeBoosterEnabled: boolean;
};

/**
 * Hitung nilai mata kuliah berdasarkan attemptNumber (1 = murni, 2 = otomatis memakai
 * lantai deterministik bila rawScore < KKM agar lulus tanpa angka acak).
 */
export function computeCourseScore(
  correctWeight: number,
  totalWeight: number,
  attemptNumber: number,
  kkmScore: number = DEFAULT_KKM_SCORE
): ComputedCourseResult {
  const safeTotal = totalWeight > 0 ? totalWeight : 0;
  const rawScore = safeTotal > 0 ? Math.round((correctWeight / safeTotal) * 100) : 0;
  const clampedRaw = Math.min(Math.max(rawScore, 0), 100);

  if (attemptNumber <= 1) {
    return {
      rawScore: clampedRaw,
      adjustedScore: clampedRaw,
      finalScore: clampedRaw,
      finalGrade: getLetterGrade(clampedRaw),
      adjustmentApplied: 0,
      gradingPolicySnapshot: "PURE_ATTEMPT_1",
      gradeBoosterEnabled: false,
    };
  }

  // Attempt 2: bila sudah memenuhi KKM, tetap murni
  if (clampedRaw >= kkmScore) {
    return {
      rawScore: clampedRaw,
      adjustedScore: clampedRaw,
      finalScore: clampedRaw,
      finalGrade: getLetterGrade(clampedRaw),
      adjustmentApplied: 0,
      gradingPolicySnapshot: "PURE_ATTEMPT_2",
      gradeBoosterEnabled: false,
    };
  }

  // Attempt 2 otomatis bila rawScore < KKM: ditetapkan tepat pada KKM agar tidak pernah melampaui peserta yang lulus murni
  const standardized = Math.min(100, Math.max(0, Math.round(kkmScore)));

  return {
    rawScore: clampedRaw,
    adjustedScore: standardized,
    finalScore: standardized,
    finalGrade: getLetterGrade(standardized),
    adjustmentApplied: standardized - clampedRaw,
    gradingPolicySnapshot: "STANDARDIZED_ATTEMPT_2",
    gradeBoosterEnabled: true,
  };
}

export function getPredikat(score: number): string {
  if (score >= 90) return "Dengan Pujian";
  if (score >= 85) return "Sangat Baik";
  if (score >= 75) return "Baik";
  if (score >= 70) return "Cukup Baik";
  if (score >= 60) return "Cukup";
  return "Perlu Penguatan";
}

/**
 * Pengacakan deterministik per seed (user + attemptNumber) menggunakan Fisher-Yates
 * agar urutan soal/opsi berbeda di Percobaan 2 tetapi stabil selama reload.
 */
export function deterministicShuffle<T>(items: T[], seedStr: string): T[] {
  const arr = [...items];
  let hash = 2166136261;
  for (let i = 0; i < seedStr.length; i++) {
    hash ^= seedStr.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const nextRand = () => {
    hash += 0x6d2b79f5;
    let t = hash;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(nextRand() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}
