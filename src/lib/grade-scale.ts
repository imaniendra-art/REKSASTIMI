export type GradeScaleEntry = {
  score: number;
  bobot: number;
};

// Skala nilai resmi STIMI YAPMI Makassar
export const STIMI_GRADE_SCALE: Record<string, GradeScaleEntry> = {
  A: { score: 90, bobot: 4.0 },
  "A-": { score: 85, bobot: 3.7 },
  "B+": { score: 80, bobot: 3.3 },
  B: { score: 75, bobot: 3.0 },
  "B-": { score: 70, bobot: 2.7 },
  "C+": { score: 65, bobot: 2.3 },
  C: { score: 60, bobot: 2.0 },
  D: { score: 50, bobot: 1.0 },
  E: { score: 40, bobot: 0.0 },
};

export function getGradeInfo(letter?: string | null): GradeScaleEntry {
  if (!letter) return { score: 0, bobot: 0 };
  return STIMI_GRADE_SCALE[letter.trim().toUpperCase()] ?? { score: 0, bobot: 0 };
}
