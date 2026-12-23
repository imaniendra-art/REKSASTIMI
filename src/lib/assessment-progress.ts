import { cache } from "react";
import { AssessmentAttempt } from "@/models/AssessmentAttempt";
import { ApplicantProfile } from "@/models/ApplicantProfile";
import { F02Pengajuan } from "@/models/F02Pengajuan";
import { F03Evaluasi } from "@/models/F03Evaluasi";
import { Klaster } from "@/models/Klaster";
import { KlasterMatkul } from "@/models/KlasterMatkul";
import { isAttemptCompleted } from "@/lib/f03";

const statusOrder = [
  "PENDAFTARAN",
  "LENGKAPI_CV",
  "PEMBAYARAN",
  "ASESMEN_F02",
  "ASESMEN_KOMPETENSI",
  "EVALUASI_F03",
  "EVALUASI_ASESOR",
  "KONFIRMASI_HASIL",
  "SIAP_PLENO",
  "LULUS"
];

function isBeforeStatus(currentStatus: string | undefined, targetStatus: string) {
  const currentIndex = statusOrder.indexOf(currentStatus || "PENDAFTARAN");
  const targetIndex = statusOrder.indexOf(targetStatus);
  return currentIndex === -1 || (targetIndex !== -1 && currentIndex < targetIndex);
}

const getClaimedContext = cache(async (userId: string) => {
  const f02Claims = await F02Pengajuan.find({ userId }).select("matkulId").lean();
  const matkulIds = f02Claims
    .map((claim: any) => claim.matkulId)
    .filter(Boolean);

  if (matkulIds.length === 0) {
    return { claimedMatkulIdSet: new Set<string>(), klasterIds: [] as string[] };
  }

  const klasterMatkuls = await KlasterMatkul.find({ matkulId: { $in: matkulIds } })
    .select("klasterId matkulId")
    .lean();
  const candidateKlasterIds = [...new Set(klasterMatkuls.map((km: any) => km.klasterId?.toString()).filter(Boolean))];
  if (candidateKlasterIds.length === 0) {
    return {
      claimedMatkulIdSet: new Set(matkulIds.map((id: any) => id.toString())),
      klasterIds: [] as string[],
    };
  }

  const activeKlasters = await Klaster.find({
    _id: { $in: candidateKlasterIds },
    isActive: { $ne: false }
  }).select("_id").lean();

  return {
    claimedMatkulIdSet: new Set(matkulIds.map((id: any) => id.toString())),
    klasterIds: activeKlasters.map((klaster: any) => klaster._id.toString()),
  };
});

export async function getClaimedActiveKlasterIds(userId: string) {
  const { klasterIds } = await getClaimedContext(userId);
  return klasterIds;
}

export async function hasCompletedAllClaimedAssessments(userId: string) {
  const klasterIds = await getClaimedActiveKlasterIds(userId);
  if (klasterIds.length === 0) return false;

  const attempts = await AssessmentAttempt.find({
    userId,
    klasterId: { $in: klasterIds }
  }).select("klasterId status submittedAt").lean();

  const attemptsMap = new Map();
  attempts.forEach((attempt: any) => {
    attemptsMap.set(attempt.klasterId?.toString(), attempt);
  });

  return klasterIds.every((klasterId) => isAttemptCompleted(attemptsMap.get(klasterId)));
}

export async function syncProfileToF03WhenAssessmentsComplete(userId: string) {
  const [allAssessmentsCompleted, profile] = await Promise.all([
    hasCompletedAllClaimedAssessments(userId),
    ApplicantProfile.findOne({ userId }).select("statusRpl progress").lean() as Promise<any>,
  ]);
  if (!allAssessmentsCompleted) return false;
  if (!profile || !isBeforeStatus(profile.statusRpl, "EVALUASI_F03")) return false;

  await ApplicantProfile.updateOne(
    { userId },
    {
      $set: {
        statusRpl: "EVALUASI_F03",
        statusAsesmen: "SELESAI",
        statusF03: "BELUM",
        "progress.assessmentStatus": "SELESAI",
        "progress.f03Status": "BELUM"
      }
    }
  );

  return true;
}

export async function syncProfileToEvaluasiAsesorWhenF03Complete(userId: string) {
  const { claimedMatkulIdSet, klasterIds } = await getClaimedContext(userId);
  if (klasterIds.length === 0) return false;

  // Batch all klaster-matkul, submitted F03, and profile lookups concurrently (replaces N+1 loop)
  const [allKlasterMatkuls, submittedF03Docs, profile] = await Promise.all([
    KlasterMatkul.find({ klasterId: { $in: klasterIds } }).select("klasterId matkulId").lean(),
    F03Evaluasi.find({
      userId,
      klasterId: { $in: klasterIds },
      isSubmitted: true,
    }).select("klasterId courseId").lean(),
    ApplicantProfile.findOne({ userId }).select("statusRpl progress").lean() as Promise<any>,
  ]);

  if (!profile || !isBeforeStatus(profile.statusRpl, "EVALUASI_ASESOR")) return false;

  const validByKlaster = new Map<string, Set<string>>();
  for (const km of allKlasterMatkuls as any[]) {
    const kId = km.klasterId?.toString();
    const mId = km.matkulId?.toString();
    if (!kId || !mId || !claimedMatkulIdSet.has(mId)) continue;
    let set = validByKlaster.get(kId);
    if (!set) {
      set = new Set<string>();
      validByKlaster.set(kId, set);
    }
    set.add(mId);
  }

  const submittedByKlaster = new Map<string, Set<string>>();
  for (const doc of submittedF03Docs as any[]) {
    const kId = doc.klasterId?.toString();
    const cId = doc.courseId?.toString();
    if (!kId || !cId) continue;
    let set = submittedByKlaster.get(kId);
    if (!set) {
      set = new Set<string>();
      submittedByKlaster.set(kId, set);
    }
    set.add(cId);
  }

  const allSubmitted = klasterIds.every((klasterId) => {
    const validMatkulIds = validByKlaster.get(klasterId);
    if (!validMatkulIds || validMatkulIds.size === 0) return true;
    const submittedSet = submittedByKlaster.get(klasterId);
    if (!submittedSet) return false;
    for (const mId of validMatkulIds) {
      if (!submittedSet.has(mId)) return false;
    }
    return true;
  });

  if (!allSubmitted) return false;

  await ApplicantProfile.updateOne(
    { userId },
    {
      $set: {
        statusRpl: "EVALUASI_ASESOR",
        statusF03: "SELESAI",
        "progress.f03Status": "SELESAI"
      }
    }
  );

  return true;
}
