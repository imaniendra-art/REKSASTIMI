import { NextResponse } from "next/server";
import { connectMongoDB } from "@/lib/mongodb";
import { requireRoles } from "@/lib/admin-auth";
import { Klaster } from "@/models/Klaster";
import { KlasterMatkul } from "@/models/KlasterMatkul";
import { MataKuliah } from "@/models/MataKuliah";
import { AssessmentQuestion } from "@/models/AssessmentQuestion";
import { AssessmentAttempt } from "@/models/AssessmentAttempt";

const MIN_PG_PER_MATKUL = 3;

export async function GET() {
  const { response } = await requireRoles(["admin", "akademik"]);
  if (response) return response;

  try {
    await connectMongoDB();
    const klasters = await Klaster.find().sort({ createdAt: 1 }).lean();

    const [allLinks, allQuestions, allAttemptStats] = await Promise.all([
      KlasterMatkul.find()
        .populate({ path: "matkulId", model: MataKuliah, select: "kode namaMatkul" })
        .lean(),
      AssessmentQuestion.find({ isActive: true, type: "MULTIPLE_CHOICE" })
        .select("klaster course")
        .lean(),
      AssessmentAttempt.aggregate([
        {
          $group: {
            _id: "$klasterId",
            completedCount: {
              $sum: { $cond: [{ $eq: ["$status", "Completed"] }, 1, 0] },
            },
            retakeCount: {
              $sum: { $cond: [{ $eq: ["$status", "NeedsRetake"] }, 1, 0] },
            },
            attempt2PassedCount: {
              $sum: {
                $cond: [
                  {
                    $and: [
                      { $eq: ["$status", "Completed"] },
                      { $gte: ["$attemptCount", 2] },
                    ],
                  },
                  1,
                  0,
                ],
              },
            },
          },
        },
      ]),
    ]);

    const attemptStatMap = new Map<string, { completedCount: number; retakeCount: number; attempt2PassedCount: number }>();
    for (const stat of allAttemptStats) {
      attemptStatMap.set(String(stat._id), {
        completedCount: stat.completedCount || 0,
        retakeCount: stat.retakeCount || 0,
        attempt2PassedCount: stat.attempt2PassedCount || 0,
      });
    }

    const data = klasters.map((k: any) => {
      const klasterId = k._id.toString();
      const matkulLinks = allLinks.filter(
        (lm: any) => lm.klasterId?.toString() === klasterId && lm.matkulId
      );
      const pgQuestions = allQuestions.filter((q: any) => q.klaster?.toString() === klasterId);

      const pgCountByCourse = new Map<string, number>();
      for (const q of pgQuestions as any[]) {
        const cid = q.course?.toString();
        if (cid) {
          pgCountByCourse.set(cid, (pgCountByCourse.get(cid) || 0) + 1);
        }
      }

      const missingPgMatkuls = matkulLinks
        .filter((lm: any) => (pgCountByCourse.get(lm.matkulId._id.toString()) || 0) < MIN_PG_PER_MATKUL)
        .map((lm: any) => ({
          id: lm.matkulId._id.toString(),
          kode: lm.matkulId.kode,
          namaMatkul: lm.matkulId.namaMatkul,
          pgCount: pgCountByCourse.get(lm.matkulId._id.toString()) || 0,
        }));

      const activeMaterials = (k.learningMaterials || []).filter((m: any) => m.isActive !== false);
      const videoCount = activeMaterials.filter((m: any) => m.videoUrl && m.videoUrl.trim() !== "").length;
      const pdfCount = activeMaterials.filter((m: any) => m.pdfUrl && m.pdfUrl.trim() !== "").length;
      const descriptionFilledCount = activeMaterials.filter((m: any) => m.description && m.description.trim() !== "").length;
      const pretestCount = activeMaterials.reduce(
        (sum: number, m: any) => sum + ((m.pretestQuestions || []).filter((pq: any) => pq.isActive !== false).length || 0),
        0
      );
      const hasKlasterIntro = Boolean(k.lmsDeskripsi && k.lmsDeskripsi.trim() !== "");
      const stats = attemptStatMap.get(klasterId) || {
        completedCount: 0,
        retakeCount: 0,
        attempt2PassedCount: 0,
      };

      const isReady =
        hasKlasterIntro &&
        activeMaterials.length > 0 &&
        matkulLinks.length > 0 &&
        missingPgMatkuls.length === 0;

      return {
        id: klasterId,
        namaKlaster: k.namaKlaster,
        deskripsi: k.deskripsi,
        lmsDeskripsi: k.lmsDeskripsi || "",
        kkmScore: typeof k.kkmScore === "number" ? k.kkmScore : 70,
        maxAttempts: typeof k.maxAttempts === "number" ? k.maxAttempts : 2,
        examDurationMinutes: k.examDurationMinutes ?? null,
        isActive: k.isActive !== false,
        matkulCount: matkulLinks.length,
        soalCount: pgQuestions.length,
        videoCount,
        pdfCount,
        descriptionFilledCount,
        pretestCount,
        materialCount: activeMaterials.length,
        hasKlasterIntro,
        missingPgMatkuls,
        isReady,
        minPgPerMatkul: MIN_PG_PER_MATKUL,
        attemptStats: stats,
        createdAt: k.createdAt,
      };
    });

    return NextResponse.json({ data });
  } catch (error) {
    console.error("Error fetching klaster:", error);
    return NextResponse.json({ message: "Internal server error" }, { status: 500 });
  }
}
