import { NextRequest, NextResponse } from "next/server";
import { isValidObjectId } from "mongoose";
import { connectMongoDB } from "@/lib/mongodb";
import { requireRoles } from "@/lib/admin-auth";
import { Klaster } from "@/models/Klaster";
import { KlasterMatkul } from "@/models/KlasterMatkul";
import { MataKuliah } from "@/models/MataKuliah";
import { MatkulCpmk } from "@/models/MatkulCpmk";
import { normalizeYoutubeUrl } from "@/lib/youtube";

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { response } = await requireRoles(["admin", "akademik"]);
  if (response) return response;

  try {
    const resolvedParams = await params;
    if (!isValidObjectId(resolvedParams.id)) {
      return NextResponse.json({ message: "ID klaster tidak valid" }, { status: 400 });
    }

    await connectMongoDB();
    const klaster = await Klaster.findById(resolvedParams.id).lean();

    if (!klaster) {
      return NextResponse.json({ message: "Klaster tidak ditemukan" }, { status: 404 });
    }

    const klasterMatkuls = await KlasterMatkul.find({ klasterId: klaster._id })
      .populate({ path: "matkulId", model: MataKuliah, select: "kode namaMatkul sks semester" })
      .lean();

    const matkulIds = klasterMatkuls
      .filter((km: any) => km.matkulId?._id)
      .map((km: any) => km.matkulId._id);

    const cpmks = await MatkulCpmk.find({ matkulId: { $in: matkulIds } })
      .sort({ nomorUrut: 1 })
      .lean();

    const cpmksByMatkul = new Map<string, { id: string; nomorUrut: number; deskripsiCpmk: string }[]>();
    for (const c of cpmks as any[]) {
      const mId = c.matkulId.toString();
      const list = cpmksByMatkul.get(mId) || [];
      list.push({
        id: c._id.toString(),
        nomorUrut: c.nomorUrut,
        deskripsiCpmk: c.deskripsiCpmk,
      });
      cpmksByMatkul.set(mId, list);
    }

    const matkuls = klasterMatkuls
      .filter((km: any) => km.matkulId)
      .map((km: any) => {
        const id = km.matkulId._id.toString();
        return {
          id,
          kode: km.matkulId.kode,
          namaMatkul: km.matkulId.namaMatkul,
          sks: km.matkulId.sks,
          semester: km.matkulId.semester,
          cpmks: cpmksByMatkul.get(id) || [],
        };
      });

    const k: any = klaster;
    const materials = (k.learningMaterials || [])
      .map((m: any, idx: number) => ({
        _id: m._id ? m._id.toString() : undefined,
        title: m.title || "",
        description: m.description || "",
        videoUrl: m.videoUrl || "",
        pdfUrl: m.pdfUrl || "",
        pdfSourceType: m.pdfSourceType || (String(m.pdfUrl || "").startsWith("/uploads/") ? "UPLOAD" : "URL"),
        courseId: m.courseId ? m.courseId.toString() : "",
        courseName: m.courseName || "",
        cpmkIds: Array.isArray(m.cpmkIds) ? m.cpmkIds.map((cid: any) => cid.toString()) : [],
        order: typeof m.order === "number" ? m.order : idx + 1,
        isActive: m.isActive !== false,
        pretestQuestions: (m.pretestQuestions || []).map((pq: any, pIdx: number) => ({
          _id: pq._id ? pq._id.toString() : undefined,
          questionText: pq.questionText || "",
          options: Array.isArray(pq.options) ? pq.options : [],
          correctAnswer: pq.correctAnswer || "A",
          score: typeof pq.score === "number" && pq.score > 0 ? pq.score : 10,
          order: typeof pq.order === "number" ? pq.order : pIdx + 1,
          isActive: pq.isActive !== false,
        })),
      }))
      .sort((a: any, b: any) => a.order - b.order);

    const data = {
      id: k._id.toString(),
      namaKlaster: k.namaKlaster,
      deskripsi: k.deskripsi,
      lmsDeskripsi: k.lmsDeskripsi || "",
      lmsVideos: k.lmsVideos || [],
      lmsDocuments: k.lmsDocuments || [],
      learningMaterials: materials,
      kkmScore: typeof k.kkmScore === "number" ? k.kkmScore : 70,
      maxAttempts: typeof k.maxAttempts === "number" ? k.maxAttempts : 2,
      examDurationMinutes: k.examDurationMinutes ?? null,
      isActive: k.isActive !== false,
      matkuls,
      createdAt: k.createdAt,
    };

    return NextResponse.json({ data });
  } catch (error) {
    console.error("Error fetching klaster detail:", error);
    return NextResponse.json({ message: "Internal server error" }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { response } = await requireRoles(["admin", "akademik"]);
  if (response) return response;

  try {
    const resolvedParams = await params;
    if (!isValidObjectId(resolvedParams.id)) {
      return NextResponse.json({ message: "ID klaster tidak valid" }, { status: 400 });
    }

    const body = await request.json();
    const {
      lmsDeskripsi,
      lmsVideos,
      lmsDocuments,
      learningMaterials,
      isActive,
      kkmScore,
      maxAttempts,
      examDurationMinutes,
    } = body;

    await connectMongoDB();

    const updateData: any = {};
    if (lmsDeskripsi !== undefined) updateData.lmsDeskripsi = String(lmsDeskripsi);

    if (lmsVideos !== undefined && Array.isArray(lmsVideos)) {
      updateData.lmsVideos = lmsVideos.map((v: string) => normalizeYoutubeUrl(v) || v).filter(Boolean);
    }

    if (lmsDocuments !== undefined && Array.isArray(lmsDocuments)) {
      updateData.lmsDocuments = lmsDocuments;
    }

    if (kkmScore !== undefined) {
      const parsedKkm = Number(kkmScore);
      if (!Number.isFinite(parsedKkm) || parsedKkm < 0 || parsedKkm > 100) {
        return NextResponse.json({ message: "KKM harus di antara 0 hingga 100" }, { status: 400 });
      }
      updateData.kkmScore = Math.round(parsedKkm);
    }

    if (maxAttempts !== undefined) {
      const parsedMax = Number(maxAttempts);
      if (!Number.isFinite(parsedMax) || parsedMax < 1 || parsedMax > 5) {
        return NextResponse.json({ message: "Maksimal percobaan harus 1 hingga 5" }, { status: 400 });
      }
      updateData.maxAttempts = Math.round(parsedMax);
    }

    if (examDurationMinutes !== undefined) {
      if (examDurationMinutes === null || examDurationMinutes === "" || Number(examDurationMinutes) <= 0) {
        updateData.examDurationMinutes = null;
      } else {
        const parsedDuration = Number(examDurationMinutes);
        if (!Number.isFinite(parsedDuration) || parsedDuration > 360) {
          return NextResponse.json({ message: "Durasi ujian tidak valid (maks 360 menit)" }, { status: 400 });
        }
        updateData.examDurationMinutes = Math.round(parsedDuration);
      }
    }

    if (learningMaterials !== undefined) {
      if (!Array.isArray(learningMaterials)) {
        return NextResponse.json({ message: "Format learningMaterials tidak valid" }, { status: 400 });
      }

      const sanitized = [];
      for (let i = 0; i < learningMaterials.length; i++) {
        const m = learningMaterials[i];
        let normalizedVideo = "";
        if (m.videoUrl && String(m.videoUrl).trim() !== "") {
          const parsed = normalizeYoutubeUrl(String(m.videoUrl));
          if (!parsed) {
            return NextResponse.json(
              { message: `Link video YouTube tidak valid pada materi "${m.title || `#${i + 1}`}".` },
              { status: 400 }
            );
          }
          normalizedVideo = parsed;
        }

        const pdfUrl = String(m.pdfUrl || "").trim();
        const pdfSourceType =
          m.pdfSourceType === "UPLOAD" || pdfUrl.startsWith("/uploads/") ? "UPLOAD" : "URL";

        const cpmkIds = Array.isArray(m.cpmkIds)
          ? m.cpmkIds.filter((cid: string) => isValidObjectId(cid))
          : [];

        const validCourseId = m.courseId && isValidObjectId(m.courseId) ? m.courseId : null;

        sanitized.push({
          ...(m._id && isValidObjectId(m._id) ? { _id: m._id } : {}),
          title: String(m.title || "").trim(),
          description: String(m.description || "").trim(),
          videoUrl: normalizedVideo,
          pdfUrl,
          pdfSourceType,
          courseId: validCourseId,
          courseName: String(m.courseName || "").trim(),
          cpmkIds,
          order: typeof m.order === "number" ? m.order : i + 1,
          isActive: m.isActive !== false,
          pretestQuestions: Array.isArray(m.pretestQuestions)
            ? m.pretestQuestions.map((pq: any, pIdx: number) => ({
                ...(pq._id && isValidObjectId(pq._id) ? { _id: pq._id } : {}),
                questionText: String(pq.questionText || "").trim(),
                options: Array.isArray(pq.options)
                  ? pq.options.map((opt: any) => ({
                      label: String(opt.label || "").trim(),
                      text: String(opt.text || "").trim(),
                    }))
                  : [],
                correctAnswer: String(pq.correctAnswer || "A").trim(),
                score: typeof pq.score === "number" && pq.score > 0 ? pq.score : 10,
                order: typeof pq.order === "number" ? pq.order : pIdx + 1,
                isActive: pq.isActive !== false,
              }))
            : [],
        });
      }

      updateData.learningMaterials = sanitized;
    }

    if (isActive !== undefined) updateData.isActive = Boolean(isActive);

    const updatedKlaster = await Klaster.findByIdAndUpdate(
      resolvedParams.id,
      { $set: updateData },
      { new: true }
    );

    if (!updatedKlaster) {
      return NextResponse.json({ message: "Klaster tidak ditemukan" }, { status: 404 });
    }

    return NextResponse.json({
      message: "Pengaturan LMS Klaster berhasil diperbarui",
      data: { id: updatedKlaster._id.toString() },
    });
  } catch (error) {
    console.error("Error updating klaster lms settings:", error);
    return NextResponse.json({ message: "Internal server error" }, { status: 500 });
  }
}
