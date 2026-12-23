import { NextRequest, NextResponse } from "next/server";
import { isValidObjectId } from "mongoose";
import { v4 as uuidv4 } from "uuid";
import { connectMongoDB } from "@/lib/mongodb";
import { getSession } from "@/lib/session";
import { AssessmentAttempt } from "@/models/AssessmentAttempt";
import { User } from "@/models/User";
import { Klaster } from "@/models/Klaster";
import { MataKuliah } from "@/models/MataKuliah";
import { Period } from "@/models/Period";
import { ApplicantProfile } from "@/models/ApplicantProfile";
import { getPredikat } from "@/lib/grading";

export async function GET(request: NextRequest, { params }: { params: Promise<{ klasterId: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ message: "Akses ditolak" }, { status: 401 });

  try {
    const resolvedParams = await params;
    if (!isValidObjectId(resolvedParams.klasterId)) {
      return NextResponse.json({ message: "ID klaster tidak valid" }, { status: 400 });
    }

    await connectMongoDB();

    const attempt = (await AssessmentAttempt.findOne({
      userId: session.id,
      klasterId: resolvedParams.klasterId,
      status: "Completed",
    }).lean()) as any;

    if (!attempt) {
      return NextResponse.json(
        { message: "Sertifikat belum tersedia atau tes belum diselesaikan." },
        { status: 404 }
      );
    }

    // Backfill verify token untuk sertifikat lama yang belum punya token QR
    if (!attempt.certificateVerifyToken) {
      const token = uuidv4();
      await AssessmentAttempt.collection.updateOne(
        { _id: attempt._id },
        { $set: { certificateVerifyToken: token } }
      );
      attempt.certificateVerifyToken = token;
    }

    const [user, profil, klaster, activePeriod] = await Promise.all([
      User.findById(session.id).lean() as any,
      ApplicantProfile.findOne({ userId: session.id }).lean() as any,
      Klaster.findById(resolvedParams.klasterId).lean() as any,
      Period.findOne({ isActive: true }).sort({ createdAt: -1 }).lean() as any,
    ]);

    if (!user || !klaster) {
      return NextResponse.json({ message: "Data tidak lengkap" }, { status: 500 });
    }

    const matkulIds = (attempt.matkulResults || [])
      .map((r: any) => r.matkulId)
      .filter(Boolean);

    const matkulDocs =
      matkulIds.length > 0
        ? ((await MataKuliah.find({ _id: { $in: matkulIds } })
            .select("kode namaMatkul sks")
            .lean()) as any[])
        : [];

    const matkulMap = new Map<string, any>();
    for (const m of matkulDocs) {
      matkulMap.set(m._id.toString(), m);
    }

    const transkrip = (attempt.matkulResults || []).map((res: any) => {
      const m = res.matkulId ? matkulMap.get(res.matkulId.toString()) : null;
      return {
        kode: m?.kode || "-",
        matkulName: m?.namaMatkul || res.matkulName || "-",
        sks: typeof m?.sks === "number" ? m.sks : 0,
        finalScore: res.finalScore ?? 0,
        finalGrade: res.finalGrade || "-",
      };
    });

    const totalSks = transkrip.reduce((sum: number, t: any) => sum + (t.sks || 0), 0);
    const averageScore =
      transkrip.length > 0
        ? Math.round((transkrip.reduce((sum: number, t: any) => sum + (t.finalScore || 0), 0) / transkrip.length) * 10) / 10
        : 0;

    const issuedDate = attempt.certificateIssuedAt || attempt.submittedAt || new Date();
    const yearFallback = new Date(issuedDate).getFullYear();
    const periodLabel = activePeriod?.namaPeriode
      ? activePeriod.namaPeriode
      : activePeriod?.tahunAkademik
        ? `${activePeriod.tahunAkademik}${activePeriod.semester ? ` ${activePeriod.semester}` : ""}`
        : `${yearFallback}/${yearFallback + 1}`;

    return NextResponse.json({
      data: {
        certificateNumber: attempt.certificateNumber || "REKSA-LMS/...",
        verifyToken: attempt.certificateVerifyToken,
        issuedAt: issuedDate,
        periodLabel,
        totalSks,
        averageScore,
        predikat: getPredikat(averageScore),
        student: {
          fullName: user.name,
          registrationNumber: profil?.registrationNumber || profil?.nim || user.username || "-",
        },
        klaster: {
          namaKlaster: klaster.namaKlaster,
        },
        transkrip,
      },
    });
  } catch (error) {
    console.error("Error fetching sertifikat data:", error);
    return NextResponse.json({ message: "Internal server error" }, { status: 500 });
  }
}
