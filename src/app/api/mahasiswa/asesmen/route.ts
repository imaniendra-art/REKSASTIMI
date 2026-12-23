import { NextResponse } from "next/server";
import { connectMongoDB } from "@/lib/mongodb";
import { getSession } from "@/lib/session";
import { F02Pengajuan } from "@/models/F02Pengajuan";
import { KlasterMatkul } from "@/models/KlasterMatkul";
import { Klaster } from "@/models/Klaster";
import { AssessmentAttempt } from "@/models/AssessmentAttempt";
import { DEFAULT_KKM_SCORE, DEFAULT_MAX_ATTEMPTS } from "@/lib/grading";

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ message: "Akses ditolak" }, { status: 401 });

  try {
    await connectMongoDB();

    const f02Claims = await F02Pengajuan.find({ userId: session.id }).lean();
    if (!f02Claims || f02Claims.length === 0) {
      return NextResponse.json({ data: [] });
    }
    const matkulIds = f02Claims.map((claim: any) => claim.matkulId).filter(Boolean);

    const klasterMatkuls = await KlasterMatkul.find({ matkulId: { $in: matkulIds } }).lean();
    const klasterIds = [...new Set(klasterMatkuls.map((km: any) => km.klasterId.toString()))];

    if (klasterIds.length === 0) {
      return NextResponse.json({ data: [] });
    }

    const klasters = await Klaster.find({
      _id: { $in: klasterIds },
      isActive: { $ne: false },
    }).lean();

    const attempts = await AssessmentAttempt.find({
      userId: session.id,
      klasterId: { $in: klasterIds },
    })
      .select("klasterId status attemptCount submittedAt certificateNumber")
      .lean();

    const attemptsMap = new Map<string, any>();
    attempts.forEach((att: any) => {
      attemptsMap.set(att.klasterId.toString(), att);
    });

    const data = klasters.map((k: any) => {
      const klasterIdStr = k._id.toString();
      const attempt = attemptsMap.get(klasterIdStr);
      return {
        id: klasterIdStr,
        namaKlaster: k.namaKlaster,
        lmsDeskripsi: k.lmsDeskripsi || "Uji kompetensi untuk rumpun ilmu ini.",
        matkulCount: klasterMatkuls.filter((km: any) => km.klasterId.toString() === klasterIdStr).length,
        status: attempt ? attempt.status : "Not Started",
        attemptCount: attempt?.attemptCount || 0,
        kkmScore: typeof k.kkmScore === "number" ? k.kkmScore : DEFAULT_KKM_SCORE,
        maxAttempts: typeof k.maxAttempts === "number" ? k.maxAttempts : DEFAULT_MAX_ATTEMPTS,
        submittedAt: attempt ? attempt.submittedAt : null,
        certificateNumber: attempt?.certificateNumber || null,
      };
    });

    return NextResponse.json({ data });
  } catch (error) {
    console.error("Error fetching mahasiswa asesmen:", error);
    return NextResponse.json({ message: "Internal server error" }, { status: 500 });
  }
}
