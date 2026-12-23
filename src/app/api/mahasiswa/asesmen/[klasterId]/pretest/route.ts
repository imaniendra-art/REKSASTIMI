import { NextRequest, NextResponse } from "next/server";
import { isValidObjectId } from "mongoose";
import { connectMongoDB } from "@/lib/mongodb";
import { getSession } from "@/lib/session";
import { AssessmentAttempt } from "@/models/AssessmentAttempt";
import { Klaster } from "@/models/Klaster";

export async function POST(request: NextRequest, { params }: { params: Promise<{ klasterId: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ message: "Akses ditolak" }, { status: 401 });

  try {
    const resolvedParams = await params;
    if (!isValidObjectId(resolvedParams.klasterId)) {
      return NextResponse.json({ message: "ID klaster tidak valid" }, { status: 400 });
    }

    const body = await request.json();
    const { materialId, answers, isWatched } = body;

    if (!materialId) {
      return NextResponse.json({ message: "materialId wajib diisi" }, { status: 400 });
    }

    await connectMongoDB();

    const klaster = (await Klaster.findById(resolvedParams.klasterId).lean()) as any;
    if (!klaster) {
      return NextResponse.json({ message: "Klaster tidak ditemukan" }, { status: 404 });
    }

    const material = klaster.learningMaterials?.find((m: any) => m._id.toString() === materialId);
    if (!material) {
      return NextResponse.json({ message: "Materi tidak ditemukan" }, { status: 404 });
    }

    const activePretests = (material.pretestQuestions || []).filter((q: any) => q.isActive !== false);
    const hasPretests = activePretests.length > 0;
    const watchedBool = Boolean(isWatched);

    let pretestScore = 0;
    const processedAnswers: any[] = [];
    let totalScorePotential = 0;
    const hasSubmittedAnswers = hasPretests && Array.isArray(answers);

    if (hasSubmittedAnswers) {
      for (const question of activePretests) {
        const weight = typeof question.score === "number" && question.score > 0 ? question.score : 10;
        totalScorePotential += weight;
        const ans = answers.find((a: any) => a.questionId === question._id.toString());
        const selectedOption = ans ? String(ans.selectedOption || "") : "";
        const isCorrect = question.correctAnswer === selectedOption;
        if (isCorrect) {
          pretestScore += weight;
        }
        processedAnswers.push({
          questionId: question._id,
          selectedOption,
          isCorrect,
        });
      }
    }

    const finalScore = totalScorePotential > 0 ? Math.round((pretestScore / totalScorePotential) * 100) : undefined;

    let attempt = await AssessmentAttempt.findOne({
      userId: session.id,
      klasterId: resolvedParams.klasterId,
    });

    if (!attempt) {
      attempt = new AssessmentAttempt({
        userId: session.id,
        klasterId: resolvedParams.klasterId,
        status: "Draft",
        learningProgress: [],
      });
    }

    const progressIndex = attempt.learningProgress.findIndex(
      (p: any) => p.materialId?.toString() === materialId
    );
    const existing = progressIndex > -1 ? attempt.learningProgress[progressIndex].toObject() : null;

    // Jika materi tidak punya pretest, selesai cukup dengan isWatched=true
    const isCompleted = hasPretests
      ? watchedBool && (hasSubmittedAnswers || Boolean(existing?.pretestSubmittedAt))
      : watchedBool;

    const progressData = {
      materialId: material._id,
      isWatched: watchedBool || Boolean(existing?.isWatched),
      watchedAt: existing?.watchedAt || (watchedBool ? new Date() : undefined),
      pretestSubmittedAt: hasSubmittedAnswers ? new Date() : existing?.pretestSubmittedAt,
      pretestScore: hasSubmittedAnswers ? finalScore : existing?.pretestScore,
      isCompleted,
      pretestAnswers: hasSubmittedAnswers ? processedAnswers : existing?.pretestAnswers || [],
    };

    if (progressIndex > -1) {
      attempt.learningProgress[progressIndex] = progressData;
    } else {
      attempt.learningProgress.push(progressData);
    }

    await attempt.save();

    return NextResponse.json({
      message: "Progres materi tersimpan",
      data: {
        materialId,
        isCompleted: progressData.isCompleted,
        hasPretests,
        pretestScore: hasSubmittedAnswers ? finalScore : undefined,
        correctCount: hasSubmittedAnswers ? processedAnswers.filter((a) => a.isCorrect).length : undefined,
        totalQuestions: hasSubmittedAnswers ? processedAnswers.length : 0,
      },
    });
  } catch (error) {
    console.error("Error submitting pretest:", error);
    return NextResponse.json({ message: "Internal server error" }, { status: 500 });
  }
}
