import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectMongoDB } from "@/lib/mongodb";
import { getAdminReturnSession, getSession } from "@/lib/session";
import { PenilaiPlotting } from "@/models/PenilaiPlotting";
import { F03Evaluasi } from "@/models/F03Evaluasi";
import { HasilPenilaianKonfirmasi } from "@/models/HasilPenilaianKonfirmasi";

export const dynamic = "force-dynamic";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ plottingId: string }> }
) {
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

    const plotting = await PenilaiPlotting.findOne({
      _id: plottingId,
      status: { $ne: "Dibatalkan" },
    });

    if (!plotting) {
      return NextResponse.json({ message: "Plotting tidak ditemukan" }, { status: 404 });
    }

    if ((plotting as any).penilaiId.toString() !== session.id) {
      return NextResponse.json(
        { message: "Akses ditolak: Data ini bukan plotting Anda" },
        { status: 403 }
      );
    }

    const [konfirmasi, adminReturn] = await Promise.all([
      HasilPenilaianKonfirmasi.findOne({
        plottingId: (plotting as any)._id,
        mahasiswaId: (plotting as any).mahasiswaId,
        klasterId: (plotting as any).klasterId,
      }).lean(),
      getAdminReturnSession(),
    ]);

    if ((konfirmasi as any)?.status === "Dikonfirmasi" && !adminReturn) {
      return NextResponse.json(
        { message: "Penilaian telah dikonfirmasi oleh admin dan terkunci." },
        { status: 400 }
      );
    }

    const body = await req.json();
    const reason = typeof body?.reason === "string" ? body.reason.trim() : "";
    const applyToAll = Boolean(body?.applyToAll);
    const f03EvaluasiId = typeof body?.f03EvaluasiId === "string" ? body.f03EvaluasiId : "";

    if (!reason) {
      return NextResponse.json(
        { message: "Alasan pengembalian bukti wajib diisi." },
        { status: 400 }
      );
    }

    const updateFields = {
      revisionStatus: "NEED_REVISION",
      revisionReason: reason,
      revisionRequestedAt: new Date(),
      revisionRequestedBy: session.id,
    };

    let modifiedCount = 0;

    if (applyToAll) {
      const res = await F03Evaluasi.updateMany(
        {
          userId: (plotting as any).mahasiswaId,
          klasterId: (plotting as any).klasterId,
        },
        { $set: updateFields }
      );
      modifiedCount = res.modifiedCount || res.matchedCount || 0;
    } else {
      if (!mongoose.Types.ObjectId.isValid(f03EvaluasiId)) {
        return NextResponse.json(
          { message: "ID data F03 mata kuliah tidak valid." },
          { status: 400 }
        );
      }

      const updated = await F03Evaluasi.findOneAndUpdate(
        {
          _id: f03EvaluasiId,
          userId: (plotting as any).mahasiswaId,
          klasterId: (plotting as any).klasterId,
        },
        { $set: updateFields },
        { new: true }
      );

      if (!updated) {
        return NextResponse.json(
          { message: "Data portofolio mata kuliah tidak ditemukan." },
          { status: 404 }
        );
      }
      modifiedCount = 1;
    }

    return NextResponse.json({
      message: applyToAll
        ? `Permintaan perbaikan bukti dikirim ke mahasiswa untuk ${modifiedCount} mata kuliah di klaster ini.`
        : "Permintaan perbaikan bukti berhasil dikirim ke mahasiswa.",
      modifiedCount,
    });
  } catch (error) {
    console.error("Error returning F03 evidence:", error);
    return NextResponse.json({ message: "Internal server error" }, { status: 500 });
  }
}
