import { NextRequest, NextResponse } from "next/server";
import { isValidObjectId } from "mongoose";
import { connectMongoDB } from "@/lib/mongodb";
import { requireRoles } from "@/lib/admin-auth";
import { AssessmentQuestion } from "@/models/AssessmentQuestion";

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ questionId: string }> }) {
  const { response } = await requireRoles(["admin", "akademik"]);
  if (response) return response;

  try {
    const resolvedParams = await params;
    if (!isValidObjectId(resolvedParams.questionId)) {
      return NextResponse.json({ message: "ID soal tidak valid" }, { status: 400 });
    }

    const body = await request.json();
    const { course, cpmkIds, type, questionText, options, correctAnswer, score, order, isActive } = body;

    await connectMongoDB();

    const updateData: any = {};
    if (course !== undefined) updateData.course = course && isValidObjectId(course) ? course : null;
    if (cpmkIds !== undefined && Array.isArray(cpmkIds)) {
      updateData.cpmkIds = cpmkIds.filter((id: string) => isValidObjectId(id));
    }
    if (type !== undefined) updateData.type = type === "ESSAY" ? "ESSAY" : "MULTIPLE_CHOICE";
    if (questionText !== undefined) {
      const trimmed = String(questionText).trim();
      if (!trimmed) {
        return NextResponse.json({ message: "Pertanyaan tidak boleh kosong" }, { status: 400 });
      }
      updateData.questionText = trimmed;
    }

    if (updateData.type === "ESSAY") {
      updateData.options = [];
      updateData.correctAnswer = "";
    } else {
      if (options !== undefined && Array.isArray(options)) {
        updateData.options = options
          .map((opt: any) => ({
            label: String(opt.label || "").trim().toUpperCase(),
            text: String(opt.text || "").trim(),
          }))
          .filter((opt) => opt.label && opt.text);
      }
      if (correctAnswer !== undefined) {
        updateData.correctAnswer = String(correctAnswer).trim().toUpperCase();
      }
    }

    if (score !== undefined) {
      const parsedScore = Number(score);
      if (!Number.isFinite(parsedScore) || parsedScore <= 0) {
        return NextResponse.json({ message: "Bobot soal harus lebih dari 0" }, { status: 400 });
      }
      updateData.score = parsedScore;
    }

    if (order !== undefined && Number.isFinite(Number(order))) updateData.order = Number(order);
    if (isActive !== undefined) updateData.isActive = Boolean(isActive);

    const updatedQuestion = await AssessmentQuestion.findByIdAndUpdate(
      resolvedParams.questionId,
      { $set: updateData },
      { new: true }
    );

    if (!updatedQuestion) {
      return NextResponse.json({ message: "Pertanyaan tidak ditemukan" }, { status: 404 });
    }

    return NextResponse.json({
      message: "Pertanyaan berhasil diperbarui",
      data: { id: updatedQuestion._id.toString() },
    });
  } catch (error) {
    console.error("Error updating question:", error);
    return NextResponse.json({ message: "Internal server error" }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ questionId: string }> }) {
  const { response } = await requireRoles(["admin", "akademik"]);
  if (response) return response;

  try {
    const resolvedParams = await params;
    if (!isValidObjectId(resolvedParams.questionId)) {
      return NextResponse.json({ message: "ID soal tidak valid" }, { status: 400 });
    }

    const klasterId = request.nextUrl.searchParams.get("klasterId");
    const filter: Record<string, unknown> = { _id: resolvedParams.questionId };
    if (klasterId) {
      if (!isValidObjectId(klasterId)) {
        return NextResponse.json({ message: "ID klaster tidak valid" }, { status: 400 });
      }
      filter.klaster = klasterId;
    }

    await connectMongoDB();
    const deleted = await AssessmentQuestion.findOneAndDelete(filter);

    if (!deleted) {
      return NextResponse.json({ message: "Pertanyaan tidak ditemukan" }, { status: 404 });
    }

    return NextResponse.json({
      message: "Pertanyaan berhasil dihapus",
      data: { id: deleted._id.toString() },
    });
  } catch (error) {
    console.error("Error deleting question:", error);
    return NextResponse.json({ message: "Internal server error" }, { status: 500 });
  }
}
