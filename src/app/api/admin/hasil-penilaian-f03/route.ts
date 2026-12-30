import { NextRequest, NextResponse } from "next/server";
import { connectMongoDB } from "@/lib/mongodb";
import { getSession } from "@/lib/session";
import { PenilaiPlotting } from "@/models/PenilaiPlotting";
import { KlasterMatkul } from "@/models/KlasterMatkul";
import { F02Pengajuan } from "@/models/F02Pengajuan";
import { F03Evaluasi } from "@/models/F03Evaluasi";
import { HasilPenilaianKonfirmasi } from "@/models/HasilPenilaianKonfirmasi";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const session = await getSession();
    if (session?.role !== "admin") {
      return NextResponse.json({ message: "Akses ditolak" }, { status: 403 });
    }

    await connectMongoDB();

    const url = new URL(req.url);
    const filterKlasterId = url.searchParams.get("klasterId") || "";
    const filterPenilaiId = url.searchParams.get("penilaiId") || "";
    const filterStatusPenilaian = url.searchParams.get("statusPenilaian") || "";
    const filterStatusKonfirmasi = url.searchParams.get("statusKonfirmasi") || "";
    const search = (url.searchParams.get("search") || "").toLowerCase().trim();

    const plottings = await PenilaiPlotting.find({ status: { $ne: "Dibatalkan" } })
      .populate("mahasiswaId", "name username")
      .populate("klasterId", "namaKlaster")
      .populate("penilaiId", "name")
      .sort({ createdAt: -1 })
      .lean();

    const validPlottings = (plottings as any[]).filter(
      (p) => p.mahasiswaId && p.klasterId && p.penilaiId
    );

    // Kumpulkan opsi dropdown klaster & penilai dari data plotting
    const klasterOptionMap = new Map<string, string>();
    const penilaiOptionMap = new Map<string, string>();
    for (const p of validPlottings) {
      klasterOptionMap.set(p.klasterId._id.toString(), p.klasterId.namaKlaster);
      penilaiOptionMap.set(p.penilaiId._id.toString(), p.penilaiId.name);
    }

    if (validPlottings.length === 0) {
      return NextResponse.json({
        data: [],
        filters: { klasters: [], penilais: [] },
      });
    }

    const klasterIds = [...klasterOptionMap.keys()];
    const studentIds = [...new Set(validPlottings.map((p) => p.mahasiswaId._id.toString()))];
    const plottingIds = validPlottings.map((p) => p._id);

    // Batch semua query pendukung secara paralel (hindari N+1 loop)
    const [allKlasterMatkul, allF02, allF03, allKonfirmasi] = await Promise.all([
      KlasterMatkul.find({ klasterId: { $in: klasterIds } }).select("klasterId matkulId").lean(),
      F02Pengajuan.find({ userId: { $in: studentIds } }).select("userId matkulId").lean(),
      F03Evaluasi.find({ userId: { $in: studentIds }, klasterId: { $in: klasterIds } })
        .select("userId klasterId courseId nilaiHuruf statusValidasi catatanAsesor")
        .lean(),
      HasilPenilaianKonfirmasi.find({ plottingId: { $in: plottingIds } })
        .select("plottingId status")
        .lean(),
    ]);

    const matkulsByKlaster = new Map<string, string[]>();
    for (const km of allKlasterMatkul as any[]) {
      const kId = km.klasterId?.toString();
      const mId = km.matkulId?.toString();
      if (!kId || !mId) continue;
      const arr = matkulsByKlaster.get(kId) ?? [];
      arr.push(mId);
      matkulsByKlaster.set(kId, arr);
    }

    const f02ByStudent = new Map<string, Set<string>>();
    for (const f of allF02 as any[]) {
      const uId = f.userId?.toString();
      const mId = f.matkulId?.toString();
      if (!uId || !mId) continue;
      let set = f02ByStudent.get(uId);
      if (!set) {
        set = new Set();
        f02ByStudent.set(uId, set);
      }
      set.add(mId);
    }

    const f03ByKey = new Map<string, any>();
    for (const f of allF03 as any[]) {
      const uId = f.userId?.toString();
      const kId = f.klasterId?.toString();
      const cId = f.courseId?.toString();
      if (uId && kId && cId) {
        f03ByKey.set(`${uId}:${kId}:${cId}`, f);
      }
    }

    const konfirmasiByPlotting = new Map<string, string>();
    for (const k of allKonfirmasi as any[]) {
      if (k.plottingId) {
        konfirmasiByPlotting.set(k.plottingId.toString(), k.status);
      }
    }

    const result = [];

    for (const plot of validPlottings) {
      const mId = plot.mahasiswaId._id.toString();
      const kId = plot.klasterId._id.toString();
      const pId = plot.penilaiId._id.toString();

      if (filterKlasterId && kId !== filterKlasterId) continue;
      if (filterPenilaiId && pId !== filterPenilaiId) continue;

      if (search) {
        const studentName = plot.mahasiswaId.name?.toLowerCase() || "";
        const studentNim = plot.mahasiswaId.username?.toLowerCase() || "";
        const penilaiName = plot.penilaiId.name?.toLowerCase() || "";
        if (!studentName.includes(search) && !studentNim.includes(search) && !penilaiName.includes(search)) {
          continue;
        }
      }

      const allMatkulIds = matkulsByKlaster.get(kId) ?? [];
      const claimedSet = f02ByStudent.get(mId);
      const claimedInKlaster = claimedSet
        ? allMatkulIds.filter((id) => claimedSet.has(id))
        : [];
      const activeMatkulIds = claimedInKlaster.length > 0 ? claimedInKlaster : allMatkulIds;
      const totalMatkul = activeMatkulIds.length;

      let totalSudahDinilai = 0;
      let totalSebagian = 0;

      for (const mIdStr of activeMatkulIds) {
        const f03 = f03ByKey.get(`${mId}:${kId}:${mIdStr}`);
        if (f03) {
          const hasNilai = Boolean(f03.nilaiHuruf);
          const hasVatm = Array.isArray(f03.statusValidasi) && f03.statusValidasi.length > 0;
          if (hasNilai && hasVatm) {
            totalSudahDinilai++;
          } else if (hasVatm || f03.catatanAsesor) {
            totalSebagian++;
          }
        }
      }

      let statusPenilaian = "Belum Dinilai";
      if (totalSudahDinilai === totalMatkul && totalMatkul > 0) {
        statusPenilaian = "Lengkap";
      } else if (totalSudahDinilai > 0 || totalSebagian > 0) {
        statusPenilaian = "Sebagian";
      }

      if (filterStatusPenilaian && filterStatusPenilaian !== statusPenilaian) continue;

      const statusKonfirmasi = konfirmasiByPlotting.get(plot._id.toString()) || "Belum Dikonfirmasi";
      if (filterStatusKonfirmasi && filterStatusKonfirmasi !== statusKonfirmasi) continue;

      result.push({
        plottingId: plot._id.toString(),
        mahasiswaId: mId,
        mahasiswaNama: plot.mahasiswaId.name,
        username: plot.mahasiswaId.username,
        klasterId: kId,
        klasterName: plot.klasterId.namaKlaster,
        penilaiId: pId,
        penilaiNama: plot.penilaiId.name,
        statusPlotting: plot.status,
        totalMatkul,
        totalSudahDinilai,
        totalBelumDinilai: totalMatkul - totalSudahDinilai,
        progressPenilaian: totalMatkul > 0 ? Math.round((totalSudahDinilai / totalMatkul) * 100) : 0,
        statusPenilaian,
        statusKonfirmasi,
        assignedAt: plot.assignedAt,
        updatedAt: plot.updatedAt,
      });
    }

    const klasters = [...klasterOptionMap.entries()]
      .map(([id, nama]) => ({ id, nama }))
      .sort((a, b) => a.nama.localeCompare(b.nama));
    const penilais = [...penilaiOptionMap.entries()]
      .map(([id, nama]) => ({ id, nama }))
      .sort((a, b) => a.nama.localeCompare(b.nama));

    return NextResponse.json({
      data: result,
      filters: { klasters, penilais },
    });
  } catch (error: any) {
    console.error("Error fetching hasil penilaian f03:", error);
    return NextResponse.json({ message: "Internal server error" }, { status: 500 });
  }
}
