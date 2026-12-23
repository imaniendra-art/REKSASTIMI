import { NextRequest, NextResponse } from "next/server";
import { isValidObjectId } from "mongoose";
import { connectMongoDB } from "@/lib/mongodb";
import { getSession } from "@/lib/session";
import { F02Pengajuan } from "@/models/F02Pengajuan";
import { KlasterMatkul } from "@/models/KlasterMatkul";
import { Klaster } from "@/models/Klaster";
import { MataKuliah } from "@/models/MataKuliah";
import { AssessmentQuestion } from "@/models/AssessmentQuestion";
import { AssessmentAttempt } from "@/models/AssessmentAttempt";
import {
  DEFAULT_KKM_SCORE,
  DEFAULT_MAX_ATTEMPTS,
  deterministicShuffle,
} from "@/lib/grading";

export async function GET(request: NextRequest, { params }: { params: Promise<{ klasterId: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ message: "Akses ditolak" }, { status: 401 });

  try {
    const resolvedParams = await params;
    if (!isValidObjectId(resolvedParams.klasterId)) {
      return NextResponse.json({ message: "ID klaster tidak valid" }, { status: 400 });
    }

    await connectMongoDB();

    const klaster = (await Klaster.findById(resolvedParams.klasterId).lean()) as any;
    if (!klaster || klaster.isActive === false) {
      return NextResponse.json({ message: "Klaster tidak ditemukan atau tidak aktif" }, { status: 404 });
    }

    const attempt = (await AssessmentAttempt.findOne({
      userId: session.id,
      klasterId: resolvedParams.klasterId,
    })
      .select("status attemptCount learningProgress matkulResults submittedAt certificateNumber")
      .lean()) as any;

    const attemptStatus = attempt ? attempt.status : "Pending";
    const attemptCount = attempt?.attemptCount || 0;
    const nextAttemptNumber = attemptCount + 1;
    const kkmScore = typeof klaster.kkmScore === "number" ? klaster.kkmScore : DEFAULT_KKM_SCORE;
    const maxAttempts = typeof klaster.maxAttempts === "number" ? klaster.maxAttempts : DEFAULT_MAX_ATTEMPTS;

    const f02Claims = await F02Pengajuan.find({ userId: session.id }).lean();
    const claimedMatkulIds = f02Claims
      .filter((claim: any) => claim.matkulId)
      .map((claim: any) => claim.matkulId.toString());

    const klasterMatkuls = await KlasterMatkul.find({ klasterId: resolvedParams.klasterId })
      .populate({ path: "matkulId", model: MataKuliah, select: "kode namaMatkul" })
      .lean();

    const validMatkuls = klasterMatkuls
      .filter((km: any) => km.matkulId && km.matkulId._id && claimedMatkulIds.includes(km.matkulId._id.toString()))
      .map((km: any) => ({
        id: km.matkulId._id.toString(),
        kode: km.matkulId.kode,
        namaMatkul: km.matkulId.namaMatkul,
      }));

    if (validMatkuls.length === 0 && attemptStatus !== "Completed") {
      return NextResponse.json({ message: "Tidak ada mata kuliah yang relevan untuk klaster ini" }, { status: 403 });
    }

    const validMatkulIds = validMatkuls.map((m) => m.id);

    // Ujian akhir otomatis berbasis Pilihan Ganda saja
    const questions = await AssessmentQuestion.find({
      klaster: resolvedParams.klasterId,
      course: { $in: validMatkulIds },
      type: "MULTIPLE_CHOICE",
      isActive: true,
    })
      .sort({ order: 1, createdAt: 1 })
      .lean();

    let secureQuestions = questions.map((q: any) => ({
      id: q._id.toString(),
      courseId: q.course ? q.course.toString() : "",
      type: "MULTIPLE_CHOICE" as const,
      questionText: q.questionText,
      score: typeof q.score === "number" && q.score > 0 ? q.score : 10,
      options: Array.isArray(q.options)
        ? q.options.map((o: any) => ({ label: o.label, text: o.text }))
        : [],
    }));

    // Acak urutan soal dan opsi saat percobaan ulang
    if (nextAttemptNumber >= 2) {
      const seed = `${session.id}-${resolvedParams.klasterId}-attempt-${nextAttemptNumber}`;
      secureQuestions = deterministicShuffle(secureQuestions, seed);
    }

    const activeMaterials = (klaster.learningMaterials || [])
      .filter((m: any) => m.isActive !== false)
      .sort((a: any, b: any) => (a.order || 0) - (b.order || 0));

    const matkulCodeMap = new Map<string, { kode: string; namaMatkul: string }>();
    for (const km of klasterMatkuls as any[]) {
      if (km.matkulId?._id) {
        matkulCodeMap.set(km.matkulId._id.toString(), {
          kode: km.matkulId.kode || "",
          namaMatkul: km.matkulId.namaMatkul || "",
        });
      }
    }

    const secureLearningMaterials = activeMaterials.map((m: any) => {
      const mCourseId = m.courseId ? m.courseId.toString() : "";
      const matchedMatkul = mCourseId ? matkulCodeMap.get(mCourseId) : undefined;
      return {
        id: m._id ? m._id.toString() : "",
        title: m.title || "",
        description: m.description || "",
        videoUrl: m.videoUrl || "",
        pdfUrl: m.pdfUrl
          ? String(m.pdfUrl).startsWith("/uploads/")
            ? `/api/files/preview?file=${encodeURIComponent(m.pdfUrl)}`
            : m.pdfUrl
          : "",
        pdfSourceType: m.pdfSourceType || (String(m.pdfUrl || "").startsWith("/uploads/") ? "UPLOAD" : "URL"),
        courseId: mCourseId,
        courseCode: matchedMatkul?.kode || "",
        courseName: m.courseName || matchedMatkul?.namaMatkul || "",
        order: m.order || 0,
        isActive: m.isActive !== false,
        pretestQuestions: (m.pretestQuestions || [])
          .filter((pq: any) => pq.isActive !== false)
          .sort((a: any, b: any) => (a.order || 0) - (b.order || 0))
          .map((pq: any) => ({
            id: pq._id ? pq._id.toString() : "",
            questionText: pq.questionText,
            options: Array.isArray(pq.options)
              ? pq.options.map((o: any) => ({ label: o.label, text: o.text }))
              : [],
            order: pq.order || 0,
            isActive: pq.isActive !== false,
          })),
      };
    });

    // Hanya kembalikan nilai akhir tanpa field internal audit
    const safeLastResults = Array.isArray(attempt?.matkulResults)
      ? attempt.matkulResults.map((r: any) => ({
          matkulId: r.matkulId?.toString() || "",
          matkulName: r.matkulName || "-",
          finalScore: r.finalScore ?? 0,
          finalGrade: r.finalGrade || "-",
        }))
      : [];

    return NextResponse.json({
      data: {
        klaster: {
          id: klaster._id.toString(),
          namaKlaster: klaster.namaKlaster,
          lmsDeskripsi: klaster.lmsDeskripsi || "",
          lmsVideos: klaster.lmsVideos || [],
          lmsDocuments: klaster.lmsDocuments || [],
          learningMaterials: secureLearningMaterials,
          kkmScore,
          maxAttempts,
          examDurationMinutes: klaster.examDurationMinutes ?? null,
        },
        matkuls: validMatkuls,
        questions: secureQuestions,
        attemptStatus,
        attemptCount,
        nextAttemptNumber,
        lastResults: safeLastResults,
        learningProgress: attempt?.learningProgress || [],
      },
    });
  } catch (error) {
    console.error("Error fetching klaster tes:", error);
    return NextResponse.json({ message: "Internal server error" }, { status: 500 });
  }
}
