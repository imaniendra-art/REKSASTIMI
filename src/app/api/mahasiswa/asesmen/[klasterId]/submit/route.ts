import { NextRequest, NextResponse } from "next/server";
import mongoose, { isValidObjectId } from "mongoose";
import { v4 as uuidv4 } from "uuid";
import { connectMongoDB } from "@/lib/mongodb";
import { getSession } from "@/lib/session";
import { AssessmentQuestion } from "@/models/AssessmentQuestion";
import { Klaster } from "@/models/Klaster";
import { MataKuliah } from "@/models/MataKuliah";
import { AssessmentAttempt } from "@/models/AssessmentAttempt";
import { F02Pengajuan } from "@/models/F02Pengajuan";
import { KlasterMatkul } from "@/models/KlasterMatkul";
import { generateNextCertificateNumber } from "@/models/Counter";
import { syncProfileToF03WhenAssessmentsComplete } from "@/lib/assessment-progress";
import {
  DEFAULT_KKM_SCORE,
  DEFAULT_MAX_ATTEMPTS,
  computeCourseScore,
} from "@/lib/grading";

type AnswerPayload = {
  questionId: string;
  selectedOption: string;
};

export async function POST(request: NextRequest, { params }: { params: Promise<{ klasterId: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ message: "Akses ditolak" }, { status: 401 });

  try {
    const resolvedParams = await params;
    if (!isValidObjectId(resolvedParams.klasterId)) {
      return NextResponse.json({ message: "ID klaster tidak valid" }, { status: 400 });
    }

    const body = await request.json();
    const { answers }: { answers: AnswerPayload[] } = body;

    if (!Array.isArray(answers)) {
      return NextResponse.json({ message: "Format jawaban tidak valid" }, { status: 400 });
    }

    await connectMongoDB();

    const userObjectId = new mongoose.Types.ObjectId(session.id);
    const klasterObjectId = new mongoose.Types.ObjectId(resolvedParams.klasterId);

    const existingAttempt = (await AssessmentAttempt.collection.findOne({
      userId: userObjectId,
      klasterId: klasterObjectId,
    })) as any;

    if (
      existingAttempt &&
      (existingAttempt.status === "Completed" || existingAttempt.status === "Submitted")
    ) {
      return NextResponse.json({ message: "Tes sudah diselesaikan sebelumnya" }, { status: 403 });
    }

    const klaster = (await Klaster.findById(resolvedParams.klasterId).lean()) as any;
    if (!klaster || klaster.isActive === false) {
      return NextResponse.json({ message: "Klaster tidak ditemukan atau tidak aktif" }, { status: 404 });
    }

    const kkmScore = typeof klaster.kkmScore === "number" ? klaster.kkmScore : DEFAULT_KKM_SCORE;
    const maxAttempts = typeof klaster.maxAttempts === "number" ? klaster.maxAttempts : DEFAULT_MAX_ATTEMPTS;

    // 1. Backend gating: seluruh materi aktif (dan pretest bila ada) wajib selesai
    if (Array.isArray(klaster.learningMaterials) && klaster.learningMaterials.length > 0) {
      const activeMaterials = klaster.learningMaterials.filter((m: any) => m.isActive !== false);
      if (activeMaterials.length > 0) {
        const learningProgress = existingAttempt?.learningProgress || [];
        const isAllCompleted = activeMaterials.every((m: any) => {
          const progress = learningProgress.find((p: any) => p.materialId?.toString() === m._id?.toString());
          if (!progress) return false;
          const activePretests = (m.pretestQuestions || []).filter((pq: any) => pq.isActive !== false);
          if (activePretests.length > 0) {
            return progress.isCompleted === true;
          }
          return progress.isWatched === true;
        });

        if (!isAllCompleted) {
          return NextResponse.json(
            { message: "Selesaikan seluruh materi dan pretest sebelum mengikuti ujian." },
            { status: 403 }
          );
        }
      }
    }

    // 2. Validasi mata kuliah F02 mahasiswa di klaster ini
    const f02Claims = await F02Pengajuan.find({ userId: session.id }).lean();
    const claimedMatkulIds = f02Claims
      .filter((claim: any) => claim.matkulId)
      .map((claim: any) => claim.matkulId.toString());

    const klasterMatkuls = await KlasterMatkul.find({ klasterId: resolvedParams.klasterId }).lean();
    const validMatkulIds = klasterMatkuls
      .filter((km: any) => km.matkulId && claimedMatkulIds.includes(km.matkulId.toString()))
      .map((km: any) => km.matkulId.toString());

    if (validMatkulIds.length === 0) {
      return NextResponse.json({ message: "Tidak ada mata kuliah yang relevan untuk klaster ini." }, { status: 403 });
    }

    // 3. Ambil SELURUH soal PG aktif dari DB (mencegah manipulasi payload parsial)
    const allDbQuestions = (await AssessmentQuestion.find({
      klaster: resolvedParams.klasterId,
      course: { $in: validMatkulIds },
      type: "MULTIPLE_CHOICE",
      isActive: true,
    }).lean()) as any[];

    if (allDbQuestions.length === 0) {
      return NextResponse.json({ message: "Soal ujian belum tersedia untuk klaster ini." }, { status: 400 });
    }

    const answerMap = new Map<string, string>();
    for (const ans of answers) {
      if (ans && typeof ans.questionId === "string") {
        answerMap.set(ans.questionId, String(ans.selectedOption || "").trim().toUpperCase());
      }
    }

    const courseGroup: Record<string, { totalWeight: number; correctWeight: number }> = {};
    const processedAnswers: any[] = [];

    for (const q of allDbQuestions) {
      const qId = q._id.toString();
      const courseIdStr = q.course.toString();
      const weight = typeof q.score === "number" && q.score > 0 ? q.score : 10;

      if (!courseGroup[courseIdStr]) {
        courseGroup[courseIdStr] = { totalWeight: 0, correctWeight: 0 };
      }

      const selectedOption = answerMap.get(qId) || "";
      const isCorrect =
        selectedOption !== "" &&
        String(q.correctAnswer || "").trim().toUpperCase() === selectedOption;

      courseGroup[courseIdStr].totalWeight += weight;
      if (isCorrect) {
        courseGroup[courseIdStr].correctWeight += weight;
      }

      processedAnswers.push({
        questionId: q._id,
        matkulId: q.course,
        selectedAnswer: selectedOption,
        isCorrect,
        weight,
      });
    }

    const currentAttemptNumber = (existingAttempt?.attemptCount || 0) + 1;
    const courseIds = Object.keys(courseGroup);
    const matkuls = await MataKuliah.find({ _id: { $in: courseIds } }).lean();

    const matkulResultsInternal: any[] = [];
    let allPassed = true;

    for (const courseId of courseIds) {
      const stats = courseGroup[courseId];
      const matkul = (matkuls as any[]).find((m) => m._id.toString() === courseId);
      const computed = computeCourseScore(
        stats.correctWeight,
        stats.totalWeight,
        currentAttemptNumber,
        kkmScore
      );

      if (computed.finalScore < kkmScore) {
        allPassed = false;
      }

      matkulResultsInternal.push({
        matkulId: new mongoose.Types.ObjectId(courseId),
        matkulName: matkul ? matkul.namaMatkul : "Mata Kuliah",
        rawScore: computed.rawScore,
        adjustedScore: computed.adjustedScore,
        finalScore: computed.finalScore,
        finalGrade: computed.finalGrade,
        gradingPolicySnapshot: computed.gradingPolicySnapshot,
        gradeBoosterEnabled: computed.gradeBoosterEnabled,
        adjustmentApplied: computed.adjustmentApplied,
      });
    }

    const overallRawScore =
      matkulResultsInternal.length > 0
        ? Math.round(
            matkulResultsInternal.reduce((sum, r) => sum + r.rawScore, 0) /
              matkulResultsInternal.length
          )
        : 0;
    const overallFinalScore =
      matkulResultsInternal.length > 0
        ? Math.round(
            matkulResultsInternal.reduce((sum, r) => sum + r.finalScore, 0) /
              matkulResultsInternal.length
          )
        : 0;

    // Lulus bila semua matkul >= KKM atau sudah mencapai batas percobaan maksimal (percobaan 2)
    const isFinalized = allPassed || currentAttemptNumber >= maxAttempts;
    const now = new Date();

    const historyEntry = {
      attemptNumber: currentAttemptNumber,
      submittedAt: now,
      answers: processedAnswers,
      matkulResults: matkulResultsInternal,
      overallRawScore,
      overallFinalScore,
      passed: isFinalized,
    };

    const nextStatus = isFinalized ? "Completed" : "NeedsRetake";
    let certificateNumber = existingAttempt?.certificateNumber;
    let certificateIssuedAt = existingAttempt?.certificateIssuedAt;
    let certificateVerifyToken = existingAttempt?.certificateVerifyToken;

    if (isFinalized && !certificateNumber) {
      certificateNumber = await generateNextCertificateNumber(now);
      certificateIssuedAt = now;
      certificateVerifyToken = uuidv4();
    }

    const priorHistory = Array.isArray(existingAttempt?.attemptHistory)
      ? existingAttempt.attemptHistory
      : [];

    const setFields: Record<string, unknown> = {
      status: nextStatus,
      attemptCount: currentAttemptNumber,
      answers: processedAnswers,
      matkulResults: matkulResultsInternal,
      attemptHistory: [...priorHistory, historyEntry],
      submittedAt: now,
      updatedAt: now,
    };

    if (certificateNumber) {
      setFields.certificateNumber = certificateNumber;
      setFields.certificateIssuedAt = certificateIssuedAt;
      setFields.certificateVerifyToken = certificateVerifyToken;
    }

    // Gunakan native collection write agar aman dari hot-reload cache schema Mongoose
    if (existingAttempt) {
      await AssessmentAttempt.collection.updateOne(
        { _id: existingAttempt._id },
        { $set: setFields }
      );
    } else {
      await AssessmentAttempt.collection.insertOne({
        userId: userObjectId,
        klasterId: klasterObjectId,
        learningProgress: [],
        createdAt: now,
        ...setFields,
      });
    }

    if (isFinalized) {
      await syncProfileToF03WhenAssessmentsComplete(session.id);
    }

    // Respons ke mahasiswa TIDAK boleh menyertakan rawScore, adjustmentApplied, atau policySnapshot
    const studentSafeResults = matkulResultsInternal.map((r) => ({
      matkulId: r.matkulId.toString(),
      matkulName: r.matkulName,
      finalScore: r.finalScore,
      finalGrade: r.finalGrade,
    }));

    return NextResponse.json({
      message: isFinalized
        ? "Uji kompetensi selesai. Sertifikat Anda telah diterbitkan."
        : "Hasil belum memenuhi standar kelulusan. Silakan ulangi uji kompetensi.",
      data: {
        status: nextStatus,
        attemptNumber: currentAttemptNumber,
        maxAttempts,
        passed: isFinalized,
        results: studentSafeResults,
        certificateNumber: isFinalized ? certificateNumber : null,
      },
    });
  } catch (error) {
    console.error("Error submitting tes:", error);
    return NextResponse.json({ message: "Internal server error" }, { status: 500 });
  }
}
