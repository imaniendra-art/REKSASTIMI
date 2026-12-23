import { NextRequest, NextResponse } from "next/server";
import { isValidObjectId } from "mongoose";
import { connectMongoDB } from "@/lib/mongodb";
import { requireRoles } from "@/lib/admin-auth";
import { AssessmentQuestion } from "@/models/AssessmentQuestion";
import { MataKuliah } from "@/models/MataKuliah";
import { MatkulCpmk } from "@/models/MatkulCpmk";

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { response } = await requireRoles(["admin", "akademik"]);
  if (response) return response;

  try {
    const resolvedParams = await params;
    if (!isValidObjectId(resolvedParams.id)) {
      return NextResponse.json({ message: "ID klaster tidak valid" }, { status: 400 });
    }

    await connectMongoDB();
    const questions = await AssessmentQuestion.find({ klaster: resolvedParams.id })
      .populate({ path: "course", model: MataKuliah, select: "kode namaMatkul" })
      .sort({ order: 1, createdAt: 1 })
      .lean();

    // Lookup CPMK terpisah agar tidak bergantung pada hot-reload cache Mongoose
    const allCpmkIds = [
      ...new Set(
        questions.flatMap((q: any) =>
          Array.isArray(q.cpmkIds) ? q.cpmkIds.map((id: any) => id?.toString()).filter(Boolean) : []
        )
      ),
    ];

    const cpmkMap = new Map<string, { id: string; nomorUrut: number; deskripsiCpmk: string }>();
    if (allCpmkIds.length > 0) {
      const cpmkDocs = await MatkulCpmk.find({ _id: { $in: allCpmkIds } })
        .select("nomorUrut deskripsiCpmk")
        .lean();
      for (const c of cpmkDocs as any[]) {
        cpmkMap.set(c._id.toString(), {
          id: c._id.toString(),
          nomorUrut: c.nomorUrut,
          deskripsiCpmk: c.deskripsiCpmk,
        });
      }
    }

    const data = questions.map((q: any) => ({
      id: q._id.toString(),
      type: q.type,
      questionText: q.questionText,
      options: q.options || [],
      correctAnswer: q.correctAnswer,
      score: typeof q.score === "number" && q.score > 0 ? q.score : 10,
      order: typeof q.order === "number" ? q.order : 0,
      isActive: q.isActive !== false,
      course: q.course
        ? { id: q.course._id.toString(), kode: q.course.kode, namaMatkul: q.course.namaMatkul }
        : null,
      cpmks: Array.isArray(q.cpmkIds)
        ? q.cpmkIds
            .map((id: any) => cpmkMap.get(id?.toString()))
            .filter(Boolean)
        : [],
    }));

    return NextResponse.json({ data });
  } catch (error) {
    console.error("Error fetching questions:", error);
    return NextResponse.json({ message: "Internal server error" }, { status: 500 });
  }
}

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { response } = await requireRoles(["admin", "akademik"]);
  if (response) return response;

  try {
    const resolvedParams = await params;
    if (!isValidObjectId(resolvedParams.id)) {
      return NextResponse.json({ message: "ID klaster tidak valid" }, { status: 400 });
    }

    const body = await request.json();
    const { course, cpmkIds, type, questionText, options, correctAnswer, score, order, isActive } = body;
    const normalizedType = type === "ESSAY" ? "ESSAY" : "MULTIPLE_CHOICE";

    if (!questionText || !String(questionText).trim()) {
      return NextResponse.json({ message: "Pertanyaan wajib diisi" }, { status: 400 });
    }

    let cleanedOptions: { label: string; text: string }[] = [];
    let cleanedAnswer: string | undefined = undefined;

    if (normalizedType === "MULTIPLE_CHOICE") {
      if (!Array.isArray(options) || options.length < 2) {
        return NextResponse.json({ message: "Minimal 2 opsi jawaban wajib diisi" }, { status: 400 });
      }
      cleanedOptions = options
        .map((opt: any) => ({
          label: String(opt.label || "").trim().toUpperCase(),
          text: String(opt.text || "").trim(),
        }))
        .filter((opt) => opt.label && opt.text);

      if (cleanedOptions.length < 4) {
        return NextResponse.json({ message: "Semua opsi A, B, C, dan D wajib diisi" }, { status: 400 });
      }

      cleanedAnswer = String(correctAnswer || "").trim().toUpperCase();
      if (!cleanedOptions.some((opt) => opt.label === cleanedAnswer)) {
        return NextResponse.json({ message: "Kunci jawaban harus sesuai salah satu opsi" }, { status: 400 });
      }
    }

    const parsedScore = Number(score);
    const validScore = Number.isFinite(parsedScore) && parsedScore > 0 ? parsedScore : 10;
    const validCpmkIds = Array.isArray(cpmkIds) ? cpmkIds.filter((id: string) => isValidObjectId(id)) : [];

    await connectMongoDB();

    const newQuestion = await AssessmentQuestion.create({
      klaster: resolvedParams.id,
      course: course && isValidObjectId(course) ? course : undefined,
      cpmkIds: validCpmkIds,
      type: normalizedType,
      questionText: String(questionText).trim(),
      options: cleanedOptions,
      correctAnswer: cleanedAnswer,
      score: validScore,
      order: Number.isFinite(Number(order)) ? Number(order) : 0,
      isActive: isActive !== undefined ? Boolean(isActive) : true,
    });

    return NextResponse.json(
      {
        message: "Pertanyaan berhasil ditambahkan",
        data: { id: newQuestion._id.toString() },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Error creating question:", error);
    return NextResponse.json({ message: "Internal server error" }, { status: 500 });
  }
}
