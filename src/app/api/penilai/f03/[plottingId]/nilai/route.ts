import { NextRequest, NextResponse } from "next/server";
import { connectMongoDB } from "@/lib/mongodb";
import { getAdminReturnSession, getSession } from "@/lib/session";
import { PenilaiPlotting } from "@/models/PenilaiPlotting";
import { F03Evaluasi } from "@/models/F03Evaluasi";
import { HasilPenilaianKonfirmasi } from "@/models/HasilPenilaianKonfirmasi";
import { KlasterMatkul } from "@/models/KlasterMatkul";
import { F02Pengajuan } from "@/models/F02Pengajuan";
import mongoose from "mongoose";

export const dynamic = "force-dynamic";

const VALID_VATM = new Set(["V", "A", "T", "M"]);
const VALID_GRADES = new Set(["A", "A-", "B+", "B", "B-", "C+", "C", "D", "E"]);

export async function POST(req: NextRequest, { params }: { params: Promise<{ plottingId: string }> }) {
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

    const plotting = await PenilaiPlotting.findOne({ _id: plottingId, status: { $ne: "Dibatalkan" } });
    if (!plotting) {
      return NextResponse.json({ message: "Plotting tidak ditemukan" }, { status: 404 });
    }

    if ((plotting as any).penilaiId.toString() !== session.id) {
      return NextResponse.json({ message: "Akses ditolak: Data ini bukan plotting Anda" }, { status: 403 });
    }

    const [konfirmasi, adminReturn] = await Promise.all([
      HasilPenilaianKonfirmasi.findOne({
        plottingId: (plotting as any)._id,
        mahasiswaId: (plotting as any).mahasiswaId,
        klasterId: (plotting as any).klasterId,
      }).lean(),
      getAdminReturnSession(),
    ]);

    const isConfirmed = (konfirmasi as any)?.status === "Dikonfirmasi";
    if (isConfirmed && !adminReturn) {
      return NextResponse.json(
        { message: "Penilaian telah dikonfirmasi oleh admin dan terkunci. Tidak dapat diubah lagi." },
        { status: 400 }
      );
    }

    const body = await req.json();
    const { entries } = body;
    if (!Array.isArray(entries)) {
      return NextResponse.json({ message: "Format data tidak valid" }, { status: 400 });
    }

    const sanitizedUpdates = [];

    for (const entry of entries) {
      if (!entry?.f03EvaluasiId || !mongoose.Types.ObjectId.isValid(entry.f03EvaluasiId)) continue;

      const validVatm = Array.isArray(entry.vatm)
        ? entry.vatm.filter((v: string) => VALID_VATM.has(v))
        : [];
      const finalGrade = VALID_GRADES.has(entry.nilaiHuruf) ? entry.nilaiHuruf : null;
      const trimmedCatatan = typeof entry.catatanPenilai === "string" ? entry.catatanPenilai.trim() : "";

      const hasInput = validVatm.length > 0 || Boolean(finalGrade) || Boolean(trimmedCatatan);
      if (!hasInput) continue;

      if ((finalGrade || validVatm.length > 0) && !trimmedCatatan) {
        return NextResponse.json(
          { message: "Catatan / Justifikasi Penilai wajib diisi untuk mata kuliah yang sudah diberi nilai atau VATM." },
          { status: 400 }
        );
      }

      sanitizedUpdates.push({
        f03EvaluasiId: entry.f03EvaluasiId,
        validVatm,
        finalGrade,
        trimmedCatatan,
        tanggalPenilaian: entry.tanggalPenilaian ? new Date(entry.tanggalPenilaian) : new Date(),
        waktuPenilaian: entry.waktuPenilaian || "",
        lokasiPenilaian: entry.lokasiPenilaian || "",
        penilai1: entry.penilai1 || session.name || "Penilai",
        penilai2: entry.penilai2 || "",
      });
    }

    if (sanitizedUpdates.length === 0) {
      return NextResponse.json(
        { message: "Belum ada data penilaian mata kuliah yang diisi untuk disimpan." },
        { status: 400 }
      );
    }

    await Promise.all(
      sanitizedUpdates.map((item) =>
        F03Evaluasi.findOneAndUpdate(
          {
            _id: item.f03EvaluasiId,
            userId: (plotting as any).mahasiswaId,
            klasterId: (plotting as any).klasterId,
          },
          {
            statusValidasi: item.validVatm,
            nilaiHuruf: item.finalGrade,
            catatanAsesor: item.trimmedCatatan,
            tanggalPenilaian: item.tanggalPenilaian,
            waktuPenilaian: item.waktuPenilaian,
            lokasiPenilaian: item.lokasiPenilaian,
            penilai1: item.penilai1,
            penilai2: item.penilai2,
            isSubmitted: Boolean(item.finalGrade && item.validVatm.length > 0),
          }
        )
      )
    );

    const klasterMatkuls = await KlasterMatkul.find({ klasterId: (plotting as any).klasterId }).select("matkulId").lean();
    const allMatkulIds = klasterMatkuls.map((km: any) => km.matkulId.toString());

    const [f02List, allF03] = await Promise.all([
      F02Pengajuan.find({ userId: (plotting as any).mahasiswaId, matkulId: { $in: allMatkulIds } })
        .select("matkulId")
        .lean(),
      F03Evaluasi.find({ userId: (plotting as any).mahasiswaId, klasterId: (plotting as any).klasterId })
        .select("nilaiHuruf statusValidasi")
        .lean(),
    ]);

    const requiredCount = f02List.length > 0 ? f02List.length : allMatkulIds.length;
    const gradedCount = allF03.filter((f: any) => f.nilaiHuruf && f.statusValidasi && f.statusValidasi.length > 0).length;

    const nextStatus = gradedCount >= requiredCount && requiredCount > 0 ? "Selesai" : "Aktif";
    if (plotting.status !== nextStatus) {
      plotting.status = nextStatus;
      await plotting.save();
    }

    const wasReturned = (konfirmasi as any)?.status === "Dikembalikan";
    if (wasReturned && nextStatus === "Selesai") {
      await HasilPenilaianKonfirmasi.findByIdAndUpdate((konfirmasi as any)._id, {
        $set: {
          status: "Belum Dikonfirmasi",
          catatanAdmin: "",
        },
      });
    }

    if (isConfirmed && adminReturn) {
      console.info("[admin-override-confirmed-f03]", {
        adminId: adminReturn.id,
        adminName: adminReturn.name,
        penilaiId: session.id,
        plottingId,
        savedCount: sanitizedUpdates.length,
        gradedCount,
        requiredCount,
      });
    }

    return NextResponse.json({
      message:
        isConfirmed && adminReturn
          ? "Perbaikan nilai oleh admin berhasil disimpan."
          : wasReturned && nextStatus === "Selesai"
          ? "Revisi penilaian selesai disimpan dan dikirim kembali ke admin untuk dikonfirmasi."
          : nextStatus === "Selesai"
          ? "Seluruh penilaian mata kuliah berhasil disimpan dan siap ditinjau admin."
          : `Draft penilaian berhasil disimpan (${gradedCount}/${requiredCount} mata kuliah selesai).`,
      savedCount: sanitizedUpdates.length,
      gradedCount,
      requiredCount,
      plottingStatus: nextStatus,
    });
  } catch (error: any) {
    console.error("Error saving penilai f03:", error);
    return NextResponse.json({ message: "Internal server error" }, { status: 500 });
  }
}
