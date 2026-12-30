import { NextRequest, NextResponse } from "next/server";
import { connectMongoDB } from "@/lib/mongodb";
import { getAdminReturnSession, getSession } from "@/lib/session";
import { PenilaiPlotting } from "@/models/PenilaiPlotting";
import { User } from "@/models/User";
import { Klaster } from "@/models/Klaster";
import { KlasterMatkul } from "@/models/KlasterMatkul";
import { MataKuliah } from "@/models/MataKuliah";
import { F02Pengajuan } from "@/models/F02Pengajuan";
import { F03Evaluasi } from "@/models/F03Evaluasi";
import { ApplicantProfile } from "@/models/ApplicantProfile";
import { HasilPenilaianKonfirmasi } from "@/models/HasilPenilaianKonfirmasi";
import { MatkulCpmk } from "@/models/MatkulCpmk";
import mongoose from "mongoose";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest, { params }: { params: Promise<{ plottingId: string }> }) {
  try {
    const session = await getSession();
    if (session?.role !== "penilai") {
      return NextResponse.json({ message: "Akses ditolak" }, { status: 403 });
    }

    const { plottingId } = await params;
    if (!mongoose.Types.ObjectId.isValid(plottingId)) {
      return NextResponse.json({ message: "ID Plotting tidak valid" }, { status: 400 });
    }

    await connectMongoDB();

    const plotting = await PenilaiPlotting.findOne({ _id: plottingId, status: { $ne: "Dibatalkan" } }).lean();
    if (!plotting) {
      return NextResponse.json({ message: "Plotting tidak ditemukan" }, { status: 404 });
    }

    const mahasiswaId = (plotting as any).mahasiswaId;
    const klasterId = (plotting as any).klasterId;

    if ((plotting as any).penilaiId.toString() !== session.id) {
      return NextResponse.json({ message: "Akses ditolak: Data ini bukan plotting Anda" }, { status: 403 });
    }

    const [student, profile, klaster, klasterMatkuls, konfirmasi, allF03, adminReturn] = await Promise.all([
      User.findById(mahasiswaId).select("name username").lean(),
      ApplicantProfile.findOne({ userId: mahasiswaId }).select("concentration").lean(),
      Klaster.findById(klasterId).select("namaKlaster").lean(),
      KlasterMatkul.find({ klasterId }).select("matkulId").lean(),
      HasilPenilaianKonfirmasi.findOne({
        plottingId: (plotting as any)._id,
        mahasiswaId,
        klasterId,
      }).lean(),
      F03Evaluasi.find({ userId: mahasiswaId, klasterId }).lean(),
      getAdminReturnSession(),
    ]);

    const allMatkulIds = klasterMatkuls.map((km: any) => km.matkulId.toString());

    const f02List = await F02Pengajuan.find({
      userId: mahasiswaId,
      matkulId: { $in: allMatkulIds },
    })
      .select("matkulId")
      .lean();

    const activeMatkulIds = f02List.length > 0 ? f02List.map((f: any) => f.matkulId.toString()) : allMatkulIds;

    const [matkuls, cpmks] = await Promise.all([
      MataKuliah.find({ _id: { $in: activeMatkulIds } }).lean(),
      MatkulCpmk.find({ matkulId: { $in: activeMatkulIds } }).lean(),
    ]);

    const defaultPenilaiName = session.name || "";

    const coursesData = matkuls.map((m: any) => {
      const f03: any = allF03.find((f: any) => f.courseId.toString() === m._id.toString());
      const mCpmks = cpmks
        .filter((c: any) => c.matkulId.toString() === m._id.toString())
        .sort((a: any, b: any) => a.nomorUrut - b.nomorUrut)
        .map((c: any) => `- ${c.deskripsiCpmk || c.deskripsi || ""}`.trim())
        .filter((line: string) => line !== "-")
        .join("\n");

      return {
        matkulId: m._id.toString(),
        kode: m.kode,
        nama: m.namaMatkul,
        sks: m.sks,
        deskripsiMatkul: m.deskripsi || "Deskripsi mata kuliah belum tersedia.",
        cplCpmk: mCpmks || "CPL/CPMK belum diatur dalam sistem.",
        f03EvaluasiId: f03?._id?.toString() || null,
        tingkatKemampuan: f03?.tingkatKemampuan || null,
        jenisBukti: f03?.jenisBukti || [],
        buktiFileUrl: f03?.buktiFileUrl || null,
        revisionStatus: f03?.revisionStatus || "NONE",
        revisionReason: f03?.revisionReason || "",
        revisionRequestedAt: f03?.revisionRequestedAt
          ? new Date(f03.revisionRequestedAt).toISOString()
          : null,
        statusValidasi: f03?.statusValidasi || [],
        nilaiHuruf: f03?.nilaiHuruf || null,
        catatanPenilai: f03?.catatanAsesor || "",
        tanggalPenilaian: f03?.tanggalPenilaian ? new Date(f03.tanggalPenilaian).toISOString().split("T")[0] : "",
        waktuPenilaian: f03?.waktuPenilaian || "",
        lokasiPenilaian: f03?.lokasiPenilaian || "",
        penilai1: f03?.penilai1 || defaultPenilaiName,
        penilai2: f03?.penilai2 || "",
        status:
          f03?.nilaiHuruf && f03?.statusValidasi && f03.statusValidasi.length > 0
            ? "Sudah Dinilai"
            : f03?.catatanAsesor || (f03?.statusValidasi && f03.statusValidasi.length > 0)
            ? "Sebagian"
            : "Belum Dinilai",
      };
    });

    const konfirmasiData = konfirmasi
      ? {
          status: (konfirmasi as any).status as "Belum Dikonfirmasi" | "Dikonfirmasi" | "Dikembalikan",
          catatanAdmin: (konfirmasi as any).catatanAdmin || "",
          confirmedAt: (konfirmasi as any).confirmedAt
            ? new Date((konfirmasi as any).confirmedAt).toISOString()
            : null,
        }
      : null;

    return NextResponse.json({
      data: {
        plotting,
        student: {
          id: (student as any)?._id?.toString() || "",
          name: (student as any)?.name || "",
          username: (student as any)?.username || "",
          concentration: (profile as any)?.concentration || "Belum dipilih",
        },
        klaster: {
          id: (klaster as any)?._id?.toString() || "",
          name: (klaster as any)?.namaKlaster || "",
        },
        konfirmasi: konfirmasiData,
        adminOverride: Boolean(adminReturn),
        isLocked: konfirmasiData?.status === "Dikonfirmasi" && !adminReturn,
        courses: coursesData,
      },
    });
  } catch (error: any) {
    console.error("Error fetching penilai f03 detail:", error);
    return NextResponse.json({ message: "Internal server error" }, { status: 500 });
  }
}
