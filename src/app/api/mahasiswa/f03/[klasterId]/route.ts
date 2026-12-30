import { NextRequest, NextResponse } from "next/server";
import { isValidObjectId } from "mongoose";
import { connectMongoDB } from "@/lib/mongodb";
import { getSession } from "@/lib/session";
import { F02Pengajuan } from "@/models/F02Pengajuan";
import { KlasterMatkul } from "@/models/KlasterMatkul";
import { Klaster } from "@/models/Klaster";
import { MataKuliah } from "@/models/MataKuliah";
import { AssessmentAttempt } from "@/models/AssessmentAttempt";
import { F03Evaluasi } from "@/models/F03Evaluasi";
import { User } from "@/models/User";
import { ApplicantProfile } from "@/models/ApplicantProfile";
import { JENIS_BUKTI_F03, isAttemptCompleted } from "@/lib/f03";

export async function GET(request: NextRequest, { params }: { params: Promise<{ klasterId: string }> }) {
  const session = await getSession();
  if (!session || session.role !== "mahasiswa") {
    return NextResponse.json({ message: "Akses ditolak" }, { status: session ? 403 : 401 });
  }
  const { klasterId } = await params;
  if (!isValidObjectId(klasterId)) {
    return NextResponse.json({ message: "ID klaster tidak valid" }, { status: 400 });
  }

  try {
    await connectMongoDB();

    // 1. Validasi Klaster dan klaim F02
    const user = await User.findById(session.id).lean();
    if (!user) return NextResponse.json({ message: "User tidak ditemukan" }, { status: 404 });
    const profile = await ApplicantProfile.findOne({ userId: session.id }).lean();

    const klaster = await Klaster.findById(klasterId).lean();
    if (!klaster) return NextResponse.json({ message: "Klaster tidak ditemukan" }, { status: 404 });

    // 2. Fetch MataKuliah from F02 for this klaster
    const f02Claims = await F02Pengajuan.find({ userId: session.id }).lean();
    const claimedMatkulIds = f02Claims.map((claim: any) => claim.matkulId.toString());

    const klasterMatkuls = await KlasterMatkul.find({ klasterId }).lean();
    const validMatkulIds = klasterMatkuls
      .filter((km: any) => claimedMatkulIds.includes(km.matkulId.toString()))
      .map((km: any) => km.matkulId);

    if (validMatkulIds.length === 0) {
      return NextResponse.json(
        { canAccess: false, reason: "Silakan pilih mata kuliah pada Form F02 terlebih dahulu." },
        { status: 403 }
      );
    }

    const attempt = await AssessmentAttempt.findOne({ userId: session.id, klasterId }).lean() as any;
    const assessmentCompleted = isAttemptCompleted(attempt);

    const matkuls = await MataKuliah.find({ _id: { $in: validMatkulIds } }).lean();

    // 4. Fetch existing F03 entries
    const existingF03 = await F03Evaluasi.find({ userId: session.id, klasterId }).lean();

    // 5. Fetch CPMK for each Matkul
    const MatkulCpmk = (await import("@/models/MatkulCpmk")).MatkulCpmk;
    const cpmks = await MatkulCpmk.find({ matkulId: { $in: validMatkulIds } }).lean();
    
    const matkulsWithCpmk = matkuls.map((m: any) => ({
      ...m,
      cpmkList: cpmks.filter((c: any) => c.matkulId.toString() === m._id.toString()).sort((a: any, b: any) => a.nomorUrut - b.nomorUrut)
    }));

    return NextResponse.json({
      canAccess: true,
      student: {
        fullName: user.name,
        nim: profile?.registrationNumber || profile?.nim || user.username,
      },
      klaster: {
        id: klaster._id,
        namaKlaster: klaster.namaKlaster,
      },
      attempt: {
        completed: assessmentCompleted,
        status: attempt?.status || "Not Started",
        certificateNumber: attempt?.certificateNumber || null,
        matkulResults: attempt?.matkulResults || []
      },
      matkuls: matkulsWithCpmk,
      existingF03,
      jenisBuktiList: JENIS_BUKTI_F03
    });

  } catch (error) {
    console.error("Error fetching f03 detail:", error);
    return NextResponse.json({ message: "Internal server error" }, { status: 500 });
  }
}

export async function POST(request: NextRequest, { params }: { params: Promise<{ klasterId: string }> }) {
  const session = await getSession();
  if (!session || session.role !== "mahasiswa") {
    return NextResponse.json({ message: "Akses ditolak" }, { status: session ? 403 : 401 });
  }
  const { klasterId } = await params;
  if (!isValidObjectId(klasterId)) {
    return NextResponse.json({ message: "ID klaster tidak valid" }, { status: 400 });
  }

  try {
    await connectMongoDB();

    // 1. Ambil attempt opsional (jika mahasiswa sudah ikut Tes Kompetensi LMS)
    const attempt = await AssessmentAttempt.findOne({ userId: session.id, klasterId }).lean() as any;

    const { entries, isSubmitted } = await request.json();

    if (!Array.isArray(entries)) {
      return NextResponse.json({ message: "Invalid payload format." }, { status: 400 });
    }

    // 2. Validasi valid matkuls
    const f02Claims = await F02Pengajuan.find({ userId: session.id }).lean();
    const claimedMatkulIds = f02Claims.map((claim: any) => claim.matkulId.toString());
    const klasterMatkuls = await KlasterMatkul.find({ klasterId }).lean();
    const validMatkulIds = klasterMatkuls
      .filter((km: any) => claimedMatkulIds.includes(km.matkulId.toString()))
      .map((km: any) => km.matkulId.toString());

    if (validMatkulIds.length === 0) {
      return NextResponse.json({ message: "Silakan pilih mata kuliah pada Form F02 terlebih dahulu." }, { status: 403 });
    }

    // 3. Upsert F03 entries
    const existingList = await F03Evaluasi.find({ userId: session.id, klasterId }).lean();
    const existingMap = new Map(existingList.map((e: any) => [e.courseId.toString(), e]));

    for (const entry of entries) {
      if (!validMatkulIds.includes(entry.courseId)) continue;
      
      if (!entry.tingkatKemampuan || !entry.jenisBukti || entry.jenisBukti.length === 0) {
        continue; // Skip invalid entries
      }

      const rawUrl = typeof entry.buktiFileUrl === "string" ? entry.buktiFileUrl.trim() : "";
      if (rawUrl && !/^https?:\/\//i.test(rawUrl)) {
        return NextResponse.json(
          { message: "Tautan bukti portofolio harus diawali http:// atau https://." },
          { status: 400 }
        );
      }

      const prev: any = existingMap.get(entry.courseId);
      const urlChanged = Boolean(prev && (prev.buktiFileUrl || "").trim() !== rawUrl);
      const shouldClearRevision = prev?.revisionStatus === "NEED_REVISION" && (Boolean(isSubmitted) || urlChanged);

      await F03Evaluasi.findOneAndUpdate(
        { userId: session.id, klasterId, courseId: entry.courseId },
        {
          $set: {
            ...(attempt?._id ? { assessmentAttemptId: attempt._id } : {}),
            tingkatKemampuan: entry.tingkatKemampuan,
            jenisBukti: entry.jenisBukti,
            buktiFileUrl: rawUrl,
            isSubmitted: isSubmitted || false,
            submittedAt: isSubmitted ? new Date() : undefined,
            ...(shouldClearRevision
              ? { revisionStatus: "NONE", revisionReason: "" }
              : {}),
          }
        },
        { upsert: true, new: true }
      );
    }

    if (isSubmitted) {
      const { syncProfileToEvaluasiAsesorWhenF03Complete } = await import("@/lib/assessment-progress");
      await syncProfileToEvaluasiAsesorWhenF03Complete(session.id);
    }

    return NextResponse.json({ message: "F03 berhasil disimpan" });
  } catch (error) {
    console.error("Error saving f03:", error);
    return NextResponse.json({ message: "Internal server error" }, { status: 500 });
  }
}
