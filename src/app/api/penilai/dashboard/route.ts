import { NextRequest, NextResponse } from "next/server";
import { connectMongoDB } from "@/lib/mongodb";
import { getSession } from "@/lib/session";
import { PenilaiPlotting } from "@/models/PenilaiPlotting";
import { User } from "@/models/User";
import { Klaster } from "@/models/Klaster";
import { KlasterMatkul } from "@/models/KlasterMatkul";
import { F02Pengajuan } from "@/models/F02Pengajuan";
import { F03Evaluasi } from "@/models/F03Evaluasi";
import { AssessmentAttempt } from "@/models/AssessmentAttempt";
import { HasilPenilaianKonfirmasi } from "@/models/HasilPenilaianKonfirmasi";
import { Period } from "@/models/Period";

export const dynamic = "force-dynamic";

const PROGRESS_PRIORITY: Record<string, number> = {
  Dikembalikan: 0,
  "Menunggu Penilaian": 1,
  "Sebagian Dinilai": 2,
  "Selesai Dinilai": 3,
};

export async function GET(req: NextRequest) {
  try {
    const session = await getSession();
    if (session?.role !== "penilai") {
      return NextResponse.json({ message: "Akses ditolak" }, { status: 403 });
    }

    await connectMongoDB();

    const searchParams = req.nextUrl.searchParams;
    const filterKlasterId = searchParams.get("klasterId") || "";
    const filterStatus = searchParams.get("status") || "";
    const filterKonfirmasi = searchParams.get("statusKonfirmasi") || "";
    const mode = searchParams.get("mode") || "all";
    const search = searchParams.get("search")?.trim().toLowerCase() || "";

    const [plottings, activePeriod] = await Promise.all([
      PenilaiPlotting.find({ penilaiId: session.id, status: { $ne: "Dibatalkan" } }).lean(),
      Period.findOne({ isActive: true }).lean(),
    ]);

    const activePeriodName = activePeriod ? activePeriod.namaPeriode : "Tidak ada periode aktif";

    if (plottings.length === 0) {
      return NextResponse.json({
        data: [],
        activePeriod: activePeriodName,
        penilaiName: session.name || "",
        filters: { klasters: [] },
        summary: { total: 0, menunggu: 0, sebagian: 0, perluRevisi: 0, selesai: 0, dikonfirmasi: 0 },
      });
    }

    const mhsIds = [...new Set(plottings.map((p: any) => p.mahasiswaId.toString()))];
    const klasterIds = [...new Set(plottings.map((p: any) => p.klasterId.toString()))];
    const plottingIds = plottings.map((p: any) => p._id);

    const [users, klasters, attempts, allKlasterMatkul, allF02, allF03, allKonfirmasi] =
      await Promise.all([
        User.find({ _id: { $in: mhsIds } }).select("name username").lean(),
        Klaster.find({ _id: { $in: klasterIds } }).select("namaKlaster").lean(),
        AssessmentAttempt.find({ userId: { $in: mhsIds }, status: "Completed" })
          .select("userId klasterId certificateNumber")
          .lean(),
        KlasterMatkul.find({ klasterId: { $in: klasterIds } }).select("klasterId matkulId").lean(),
        F02Pengajuan.find({ userId: { $in: mhsIds } }).select("userId matkulId").lean(),
        F03Evaluasi.find({ userId: { $in: mhsIds }, klasterId: { $in: klasterIds } }).lean(),
        HasilPenilaianKonfirmasi.find({ plottingId: { $in: plottingIds } }).lean(),
      ]);

    const userMap = new Map(users.map((u: any) => [u._id.toString(), u]));
    const klasterMap = new Map(klasters.map((k: any) => [k._id.toString(), k]));
    const konfirmasiMap = new Map(
      allKonfirmasi.map((k: any) => [k.plottingId.toString(), k])
    );

    const allItems = [];

    for (const plotting of plottings as any[]) {
      const mhsIdStr = plotting.mahasiswaId.toString();
      const klasterIdStr = plotting.klasterId.toString();
      const plottingIdStr = plotting._id.toString();

      const student: any = userMap.get(mhsIdStr);
      const klaster: any = klasterMap.get(klasterIdStr);
      if (!student || !klaster) continue;

      const attempt: any = attempts.find(
        (a: any) => a.userId.toString() === mhsIdStr && a.klasterId.toString() === klasterIdStr
      );
      const konfirmasi: any = konfirmasiMap.get(plottingIdStr);

      const klasterMatkulIds = allKlasterMatkul
        .filter((km: any) => km.klasterId.toString() === klasterIdStr)
        .map((km: any) => km.matkulId.toString());

      const f02MatkulIdsForStudent = allF02
        .filter((f: any) => f.userId.toString() === mhsIdStr && klasterMatkulIds.includes(f.matkulId.toString()))
        .map((f: any) => f.matkulId.toString());

      const requiredCount = f02MatkulIdsForStudent.length > 0 ? f02MatkulIdsForStudent.length : klasterMatkulIds.length;

      const studentF03 = allF03.filter(
        (f: any) => f.userId.toString() === mhsIdStr && f.klasterId.toString() === klasterIdStr
      );

      let f03Status = "Belum Diisi";
      if (studentF03.length > 0) {
        f03Status = "Sebagian";
        const isCountComplete = studentF03.length >= requiredCount;
        let minimalFieldsComplete = true;
        for (const f03 of studentF03 as any[]) {
          if (!f03.tingkatKemampuan || !f03.jenisBukti || f03.jenisBukti.length === 0 || !f03.buktiFileUrl) {
            minimalFieldsComplete = false;
            break;
          }
        }
        if (isCountComplete && minimalFieldsComplete) {
          f03Status = "Lengkap";
        }
      }

      let totalSudahDinilai = 0;
      let revisionCount = 0;
      for (const f03 of studentF03 as any[]) {
        if (f03.nilaiHuruf && f03.statusValidasi && f03.statusValidasi.length > 0) {
          totalSudahDinilai++;
        }
        if (f03.revisionStatus === "NEED_REVISION") {
          revisionCount++;
        }
      }

      let evaluationProgress = "Menunggu Penilaian";
      if (totalSudahDinilai === requiredCount && requiredCount > 0) {
        evaluationProgress = "Selesai Dinilai";
      } else if (totalSudahDinilai > 0) {
        evaluationProgress = "Sebagian Dinilai";
      }

      const statusKonfirmasi: "Belum Dikonfirmasi" | "Dikonfirmasi" | "Dikembalikan" =
        konfirmasi?.status || "Belum Dikonfirmasi";

      allItems.push({
        plottingId: plottingIdStr,
        mahasiswaId: student._id.toString(),
        mahasiswaNama: student.name,
        username: student.username,
        klasterId: klaster._id.toString(),
        klasterName: klaster.namaKlaster,
        statusPlotting: plotting.status,
        f03Status,
        evaluationProgress,
        statusKonfirmasi,
        catatanAdmin: konfirmasi?.catatanAdmin || null,
        confirmedAt: konfirmasi?.confirmedAt ? new Date(konfirmasi.confirmedAt).toISOString() : null,
        totalMatkul: requiredCount,
        totalSudahDinilai,
        totalBelumDinilai: Math.max(0, requiredCount - totalSudahDinilai),
        revisionCount,
        assignedAt: plotting.assignedAt,
        certificateNumber: attempt?.certificateNumber || null,
      });
    }

    const summary = {
      total: allItems.length,
      menunggu: allItems.filter((i) => i.evaluationProgress === "Menunggu Penilaian").length,
      sebagian: allItems.filter((i) => i.evaluationProgress === "Sebagian Dinilai").length,
      perluRevisi: allItems.filter((i) => i.statusKonfirmasi === "Dikembalikan").length,
      selesai: allItems.filter((i) => i.evaluationProgress === "Selesai Dinilai").length,
      dikonfirmasi: allItems.filter((i) => i.statusKonfirmasi === "Dikonfirmasi").length,
    };

    const klasterOptions = Array.from(
      new Map(allItems.map((i) => [i.klasterId, { id: i.klasterId, nama: i.klasterName }])).values()
    ).sort((a, b) => a.nama.localeCompare(b.nama, "id"));

    let filtered = allItems;

    if (mode === "history") {
      filtered = filtered.filter(
        (i) =>
          i.evaluationProgress === "Selesai Dinilai" ||
          i.statusKonfirmasi === "Dikonfirmasi" ||
          i.statusKonfirmasi === "Dikembalikan"
      );
    }

    if (filterKlasterId) {
      filtered = filtered.filter((i) => i.klasterId === filterKlasterId);
    }

    if (filterStatus && filterStatus !== "Semua") {
      filtered = filtered.filter((i) => i.evaluationProgress === filterStatus);
    }

    if (filterKonfirmasi && filterKonfirmasi !== "Semua") {
      filtered = filtered.filter((i) => i.statusKonfirmasi === filterKonfirmasi);
    }

    if (search) {
      filtered = filtered.filter(
        (i) =>
          i.mahasiswaNama?.toLowerCase().includes(search) ||
          i.username?.toLowerCase().includes(search) ||
          i.klasterName?.toLowerCase().includes(search)
      );
    }

    filtered.sort((a, b) => {
      const pA = a.statusKonfirmasi === "Dikembalikan" ? PROGRESS_PRIORITY.Dikembalikan : (PROGRESS_PRIORITY[a.evaluationProgress] ?? 9);
      const pB = b.statusKonfirmasi === "Dikembalikan" ? PROGRESS_PRIORITY.Dikembalikan : (PROGRESS_PRIORITY[b.evaluationProgress] ?? 9);
      if (pA !== pB) return pA - pB;
      return new Date(b.assignedAt).getTime() - new Date(a.assignedAt).getTime();
    });

    return NextResponse.json({
      data: filtered,
      activePeriod: activePeriodName,
      penilaiName: session.name || "",
      filters: { klasters: klasterOptions },
      summary,
    });
  } catch (error: any) {
    console.error("Error fetching penilai dashboard:", error);
    return NextResponse.json({ message: "Internal server error" }, { status: 500 });
  }
}
