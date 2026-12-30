import { NextRequest, NextResponse } from "next/server";
import { connectMongoDB } from "@/lib/mongodb";
import { getSession } from "@/lib/session";
import { RplFinalResult } from "@/models/RplFinalResult";
import { Period } from "@/models/Period";
import { ApplicantProfile } from "@/models/ApplicantProfile";
import { HasilPenilaianKonfirmasi } from "@/models/HasilPenilaianKonfirmasi";
import { User } from "@/models/User";
import { RplSanggahan } from "@/models/RplSanggahan";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const session = await getSession();
    if (session?.role !== "admin") return NextResponse.json({ message: "Akses ditolak" }, { status: 403 });

    await connectMongoDB();

    const searchParams = req.nextUrl.searchParams;
    const periodId = searchParams.get("periodId");
    const search = searchParams.get("search")?.toLowerCase();
    const mahasiswaDecisionStatus = searchParams.get("mahasiswaDecisionStatus");
    const statusFinalisasi = searchParams.get("statusFinalisasi");
    const plenoStatus = searchParams.get("plenoStatus");

    let targetPeriodId = periodId;
    if (!targetPeriodId) {
      const activePeriod = await Period.findOne({ isActive: true }).lean();
      if (activePeriod) targetPeriodId = activePeriod._id.toString();
    }

    const query: any = {};
    if (targetPeriodId) query.periodId = targetPeriodId;
    if (mahasiswaDecisionStatus && mahasiswaDecisionStatus !== "Semua") {
      query.mahasiswaDecisionStatus = mahasiswaDecisionStatus;
    }
    if (statusFinalisasi && statusFinalisasi !== "Semua") query.statusFinalisasi = statusFinalisasi;
    if (plenoStatus && plenoStatus !== "Semua") query.plenoStatus = plenoStatus;

    const [results, allPeriodResults, readyProfiles] = await Promise.all([
      RplFinalResult.find(query).populate("mahasiswaId", "name username").lean(),
      targetPeriodId
        ? RplFinalResult.find({ periodId: targetPeriodId }).select("mahasiswaId").lean()
        : RplFinalResult.find({}).select("mahasiswaId").lean(),
      ApplicantProfile.find({ statusRpl: "KONFIRMASI_HASIL" })
        .select("userId concentration")
        .lean(),
    ]);

    const sanggahans = await RplSanggahan.find({
      finalResultId: { $in: results.map((r: any) => r._id) },
      status: { $in: ["SUBMITTED", "DITINDAKLANJUTI"] },
    }).lean();

    let finalData = results.map((r: any) => {
      const sanggahanAktif = sanggahans.find(
        (s: any) => s.finalResultId.toString() === r._id.toString()
      );
      const canFinalize =
        r.statusFinalisasi === "DRAFT" &&
        !sanggahanAktif &&
        r.mahasiswaDecisionStatus === "DITERIMA" &&
        (r.recognizedCourses?.length || 0) > 0 &&
        r.totalSksDiakui > 0;

      return {
        _id: r._id,
        mahasiswa: {
          _id: r.mahasiswaId?._id,
          name: r.mahasiswaId?.name,
          username: r.mahasiswaId?.username,
        },
        periodId: r.periodId,
        totalSksTransfer: r.totalSksTransfer,
        totalSksPerolehan: r.totalSksPerolehan,
        totalSksDiakui: r.totalSksDiakui,
        mahasiswaDecisionStatus: r.mahasiswaDecisionStatus,
        statusFinalisasi: r.statusFinalisasi,
        plenoStatus: r.plenoStatus,
        statusSanggahan: sanggahanAktif ? sanggahanAktif.status : null,
        canFinalize,
      };
    });

    if (search) {
      finalData = finalData.filter(
        (d) =>
          d.mahasiswa?.name?.toLowerCase().includes(search) ||
          d.mahasiswa?.username?.toLowerCase().includes(search)
      );
    }

    const existingMahasiswaIds = new Set(
      (allPeriodResults as any[]).map((r) => r.mahasiswaId?.toString()).filter(Boolean)
    );
    const pendingProfiles = (readyProfiles as any[]).filter(
      (p) => p.userId && !existingMahasiswaIds.has(p.userId.toString())
    );

    let readyStudents: Array<{
      userId: string;
      name: string;
      username: string;
      concentration: string;
      confirmedKlasterCount: number;
    }> = [];

    if (pendingProfiles.length > 0) {
      const userIds = pendingProfiles.map((p) => p.userId);
      const [users, konfirmasis] = await Promise.all([
        User.find({ _id: { $in: userIds } }).select("name username").lean(),
        HasilPenilaianKonfirmasi.find({ mahasiswaId: { $in: userIds }, status: "Dikonfirmasi" })
          .select("mahasiswaId klasterId")
          .lean(),
      ]);
      const userMap = new Map((users as any[]).map((u) => [u._id.toString(), u]));
      const countMap = new Map<string, Set<string>>();
      for (const k of konfirmasis as any[]) {
        const uid = k.mahasiswaId?.toString();
        const kid = k.klasterId?.toString();
        if (!uid || !kid) continue;
        if (!countMap.has(uid)) countMap.set(uid, new Set());
        countMap.get(uid)!.add(kid);
      }

      readyStudents = pendingProfiles
        .map((p) => {
          const uid = p.userId.toString();
          const u = userMap.get(uid);
          if (!u) return null;
          return {
            userId: uid,
            name: u.name,
            username: u.username,
            concentration: p.concentration || "Belum dipilih",
            confirmedKlasterCount: countMap.get(uid)?.size || 0,
          };
        })
        .filter((s): s is NonNullable<typeof s> => Boolean(s && s.confirmedKlasterCount > 0));
    }

    return NextResponse.json({ data: finalData, readyStudents });
  } catch (error: any) {
    console.error("Error fetching finalisasi list:", error);
    return NextResponse.json({ message: "Internal server error" }, { status: 500 });
  }
}
