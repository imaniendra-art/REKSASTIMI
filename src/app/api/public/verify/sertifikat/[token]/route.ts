import { NextResponse } from "next/server";
import { connectMongoDB } from "@/lib/mongodb";
import { AssessmentAttempt } from "@/models/AssessmentAttempt";
import { User } from "@/models/User";
import { Klaster } from "@/models/Klaster";

export async function GET(req: Request, { params }: { params: Promise<{ token: string }> }) {
  try {
    const { token } = await params;
    const cleaned = decodeURIComponent(token || "").trim();
    if (!cleaned) {
      return NextResponse.json({ success: false, message: "Token verifikasi tidak valid." }, { status: 400 });
    }

    await connectMongoDB();

    const attempt = (await AssessmentAttempt.findOne({
      status: "Completed",
      $or: [{ certificateVerifyToken: cleaned }, { certificateNumber: cleaned }],
    })
      .populate({ path: "userId", model: User, select: "name username" })
      .populate({ path: "klasterId", model: Klaster, select: "namaKlaster" })
      .lean()) as any;

    if (!attempt) {
      return NextResponse.json(
        { success: false, message: "Sertifikat tidak ditemukan atau kode verifikasi tidak valid." },
        { status: 404 }
      );
    }

    // Tidak menampilkan skor internal / audit pada halaman verifikasi publik
    return NextResponse.json({
      success: true,
      data: {
        statusValiditas: "VALID",
        message: "Sertifikat uji kompetensi ini sah, diterbitkan oleh PT. Sinergi Manajemen & Teknologi Digital bekerja sama dengan STIMI YAPMI Makassar.",
        certificateNumber: attempt.certificateNumber || "-",
        klasterName: attempt.klasterId?.namaKlaster || "-",
        mahasiswaName: attempt.userId?.name || "-",
        mahasiswaIdentifier: attempt.userId?.username || "-",
        issuedAt: attempt.certificateIssuedAt || attempt.submittedAt,
        jumlahMatkul: Array.isArray(attempt.matkulResults) ? attempt.matkulResults.length : 0,
      },
    });
  } catch (error) {
    console.error("Error verifying LMS certificate:", error);
    return NextResponse.json({ success: false, message: "Internal server error" }, { status: 500 });
  }
}
