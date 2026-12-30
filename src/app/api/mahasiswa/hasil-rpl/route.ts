import { NextRequest, NextResponse } from "next/server";
import { connectMongoDB } from "@/lib/mongodb";
import { getSession } from "@/lib/session";
import { RplFinalResult } from "@/models/RplFinalResult";
import { RplSanggahan } from "@/models/RplSanggahan";
import { ApplicantProfile } from "@/models/ApplicantProfile";
import { Period } from "@/models/Period";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session || session.role !== "mahasiswa") {
      return NextResponse.json({ message: "Akses ditolak" }, { status: 403 });
    }

    await connectMongoDB();

    const [results, profile] = await Promise.all([
      RplFinalResult.find({
        mahasiswaId: session.id,
        mahasiswaDecisionStatus: { $ne: "BELUM_DIKIRIM" },
      })
        .populate("mahasiswaId", "name username")
        .populate("periodId", "namaPeriode tahunAkademik")
        .sort({ createdAt: -1 })
        .lean(),
      ApplicantProfile.findOne({ userId: session.id })
        .select("concentration registrationNumber programStudi")
        .lean(),
    ]);

    if (results.length === 0) {
      return NextResponse.json({ message: "Hasil RPL Anda belum tersedia", data: [] });
    }

    const sanggahans = await RplSanggahan.find({
      mahasiswaId: session.id,
      finalResultId: { $in: results.map((r: any) => r._id) },
    })
      .sort({ createdAt: -1 })
      .lean();

    const data = results.map((r: any) => {
      const rSanggahans = sanggahans.filter(
        (s: any) => s.finalResultId.toString() === r._id.toString()
      );
      const sanggahanAktif = rSanggahans.find((s: any) =>
        ["SUBMITTED", "DITINDAKLANJUTI"].includes(s.status)
      );
      const sanggahanTerakhir = rSanggahans.find(
        (s: any) => s.decision === "AJUKAN_SANGGAHAN"
      );

      return {
        ...r,
        programStudi: (profile as any)?.programStudi || "S1 Manajemen",
        concentration: (profile as any)?.concentration || "",
        registrationNumber: (profile as any)?.registrationNumber || r.mahasiswaId?.username || "",
        periodName: (r.periodId as any)?.namaPeriode || "",
        sanggahanAktif: sanggahanAktif || null,
        sanggahanTerakhir: sanggahanTerakhir || null,
        sanggahans: rSanggahans,
      };
    });

    // Keep Period model referenced cleanly
    void Period;

    return NextResponse.json({ data });
  } catch (error: any) {
    console.error("Error fetching mahasiswa hasil rpl:", error);
    return NextResponse.json({ message: "Internal server error" }, { status: 500 });
  }
}
