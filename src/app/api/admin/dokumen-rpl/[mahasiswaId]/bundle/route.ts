import { NextResponse } from "next/server";
import { isValidObjectId } from "mongoose";
import { connectMongoDB } from "@/lib/mongodb";
import { requireAdmin } from "@/lib/admin-auth";
import { User } from "@/models/User";
import { ApplicantProfile } from "@/models/ApplicantProfile";
import { RplFinalResult } from "@/models/RplFinalResult";
import { RplSanggahan } from "@/models/RplSanggahan";
import { PenilaiPlotting } from "@/models/PenilaiPlotting";
import { PenilaiProfile } from "@/models/PenilaiProfile";
import { RplDocument } from "@/models/RplDocument";
import { RplSkDocument } from "@/models/RplSkDocument";
import { F02Pengajuan } from "@/models/F02Pengajuan";
import { F03Evaluasi } from "@/models/F03Evaluasi";
import { Klaster } from "@/models/Klaster";
import { KlasterMatkul } from "@/models/KlasterMatkul";
import { MataKuliah } from "@/models/MataKuliah";
import { MatkulCpmk } from "@/models/MatkulCpmk";
import { HasilPenilaianKonfirmasi } from "@/models/HasilPenilaianKonfirmasi";
import { Period } from "@/models/Period";
import { getGradeInfo } from "@/lib/grade-scale";

export const dynamic = "force-dynamic";

export async function GET(req: Request, { params }: { params: Promise<{ mahasiswaId: string }> }) {
  const { response } = await requireAdmin();
  if (response) return response;

  try {
    const { mahasiswaId } = await params;
    if (!isValidObjectId(mahasiswaId)) {
      return NextResponse.json({ message: "ID mahasiswa tidak valid" }, { status: 400 });
    }
    await connectMongoDB();

    const [
      student,
      profile,
      finalDocs,
      finalResult,
      plottings,
      f02Claims,
      f03List,
      konfirmasiList,
      activePeriod,
    ] = await Promise.all([
      User.findById(mahasiswaId).select("-passwordHash").lean(),
      ApplicantProfile.findOne({ userId: mahasiswaId }).populate("periodId").lean(),
      RplDocument.find({ mahasiswaId, isLatestVersion: true }).lean(),
      RplFinalResult.findOne({ mahasiswaId }).sort({ createdAt: -1 }).lean(),
      PenilaiPlotting.find({ mahasiswaId, status: { $ne: "Dibatalkan" } })
        .populate({ path: "penilaiId", select: "name username email", model: User })
        .populate({ path: "klasterId", select: "namaKlaster", model: Klaster })
        .lean(),
      F02Pengajuan.find({ userId: mahasiswaId }).lean(),
      F03Evaluasi.find({ userId: mahasiswaId }).lean(),
      HasilPenilaianKonfirmasi.find({ mahasiswaId }).lean(),
      Period.findOne({ isActive: true }).select("namaPeriode tahunAkademik").lean(),
    ]);

    if (!student) {
      return NextResponse.json({ message: "Mahasiswa tidak ditemukan" }, { status: 404 });
    }

    const periodId = (finalResult as any)?.periodId || (profile as any)?.periodId?._id || (activePeriod as any)?._id;
    const penilaiIds = [...new Set((plottings as any[]).map((p) => p.penilaiId?._id?.toString()).filter(Boolean))];
    const klasterIds = [...new Set((plottings as any[]).map((p) => p.klasterId?._id?.toString()).filter(Boolean))];
    const f02MatkulIds = (f02Claims as any[]).map((f) => f.matkulId).filter(Boolean);

    const [klasterMatkuls, penilaiProfiles, skDocs, sanggahans] = await Promise.all([
      klasterIds.length > 0 ? KlasterMatkul.find({ klasterId: { $in: klasterIds } }).lean() : Promise.resolve([]),
      penilaiIds.length > 0 ? PenilaiProfile.find({ userId: { $in: penilaiIds } }).lean() : Promise.resolve([]),
      periodId
        ? RplSkDocument.find({ periodId, skType: { $in: ["BA_PLENO", "SK_HASIL_RPL", "SK_PENUGASAN_PENILAI"] } })
            .select("skType skNumber title status tanggalSk")
            .lean()
        : Promise.resolve([]),
      finalResult
        ? RplSanggahan.find({ finalResultId: (finalResult as any)._id }).sort({ createdAt: -1 }).lean()
        : Promise.resolve([]),
    ]);

    const allMatkulIds = [
      ...new Set([
        ...f02MatkulIds.map((id: any) => id.toString()),
        ...(klasterMatkuls as any[]).map((km) => km.matkulId.toString()),
      ]),
    ];

    const [matkuls, cpmks] =
      allMatkulIds.length > 0
        ? await Promise.all([
            MataKuliah.find({ _id: { $in: allMatkulIds } }).sort({ semester: 1, kode: 1 }).lean(),
            MatkulCpmk.find({ matkulId: { $in: allMatkulIds } }).sort({ nomorUrut: 1 }).lean(),
          ])
        : [[], []];

    const matkulMap = new Map((matkuls as any[]).map((m) => [m._id.toString(), m]));
    const penilaiProfileMap = new Map((penilaiProfiles as any[]).map((pp) => [pp.userId.toString(), pp]));
    const konfirmasiMap = new Map((konfirmasiList as any[]).map((k) => [k.klasterId?.toString(), k]));

    const f02Items = (f02Claims as any[])
      .map((f) => {
        const mk: any = matkulMap.get(f.matkulId?.toString());
        if (!mk) return null;
        return {
          matkulId: mk._id.toString(),
          kode: mk.kode,
          nama: mk.namaMatkul,
          sks: Number(mk.sks || 0),
          semester: Number(mk.semester || 0),
          jenisPengajuan: f.jenisPengajuan || "Perolehan",
        };
      })
      .filter(Boolean)
      .sort((a: any, b: any) => a.semester - b.semester || a.kode.localeCompare(b.kode));

    const clusters = (plottings as any[]).map((plot) => {
      const kId = plot.klasterId?._id?.toString() || "";
      const pId = plot.penilaiId?._id?.toString() || "";
      const pp: any = penilaiProfileMap.get(pId);
      const konf: any = konfirmasiMap.get(kId);

      const kmIds = (klasterMatkuls as any[])
        .filter((km) => km.klasterId?.toString() === kId)
        .map((km) => km.matkulId?.toString());
      const activeIds = f02Items
        .filter((f: any) => kmIds.includes(f.matkulId))
        .map((f: any) => f.matkulId);
      const useIds = activeIds.length > 0 ? activeIds : kmIds;

      let totalSks = 0;
      let totalBobotSks = 0;
      let samplePelaksanaan = { tanggal: "", waktu: "", lokasi: "" };

      const courses = useIds
        .map((mid) => {
          const mk: any = matkulMap.get(mid);
          if (!mk) return null;
          const f03: any = (f03List as any[]).find(
            (f) => f.klasterId?.toString() === kId && f.courseId?.toString() === mid
          );
          const gradeInfo = getGradeInfo(f03?.nilaiHuruf);
          const sks = Number(mk.sks || 0);
          totalSks += sks;
          totalBobotSks += gradeInfo.bobot * sks;

          if (!samplePelaksanaan.tanggal && f03?.tanggalPenilaian) {
            samplePelaksanaan = {
              tanggal: new Date(f03.tanggalPenilaian).toLocaleDateString("id-ID", {
                day: "numeric",
                month: "long",
                year: "numeric",
              }),
              waktu: f03.waktuPenilaian || "-",
              lokasi: f03.lokasiPenilaian || "-",
            };
          }

          const courseCpmks = (cpmks as any[])
            .filter((c) => c.matkulId?.toString() === mid)
            .map((c) => c.deskripsiCpmk || c.deskripsi)
            .filter(Boolean);

          return {
            matkulId: mid,
            kode: mk.kode,
            nama: mk.namaMatkul,
            sks,
            semester: Number(mk.semester || 0),
            tingkatKemampuan: f03?.tingkatKemampuan || "-",
            jenisBukti: f03?.jenisBukti || [],
            statusValidasi: f03?.statusValidasi || [],
            nilaiHuruf: f03?.nilaiHuruf || "-",
            nilaiAngka: gradeInfo.score,
            bobot: gradeInfo.bobot,
            catatanAsesor: f03?.catatanAsesor || "-",
            cpmkList: courseCpmks,
          };
        })
        .filter(Boolean);

      return {
        klasterId: kId,
        klasterName: plot.klasterId?.namaKlaster || "-",
        statusKonfirmasi: konf?.status || "Belum Dikonfirmasi",
        penilai: {
          userId: pId,
          name: pp?.namaLengkap || plot.penilaiId?.name || "-",
          jenisPenilai: pp?.jenisPenilai || "Akademisi",
          nidn: pp?.nidn || pp?.nik || "-",
          scanTtdUrl: pp?.scanTtdUrl || "",
          formCode: String(pp?.jenisPenilai || "").toLowerCase() === "praktisi" ? "F-05" : "F-04",
        },
        pelaksanaan: samplePelaksanaan,
        totalSks,
        ipkKlaster: totalSks > 0 ? Number((totalBobotSks / totalSks).toFixed(2)) : 0,
        courses,
      };
    });

    const penilais = Array.from(
      new Map(clusters.map((c) => [c.penilai.userId, c.penilai])).values()
    );

    const noReg =
      (profile as any)?.registrationNumber ||
      (profile as any)?.nim ||
      (student as any).username ||
      "-";
    const periodeName =
      (profile as any)?.periodId?.namaPeriode ||
      (activePeriod as any)?.namaPeriode ||
      "2026";
    const prodi = (profile as any)?.programStudi || "S1 Manajemen";
    const bundleDoc = (finalDocs as any[]).find((d) => d.documentType === "BUNDLE") || null;

    // Flat course list for Daftar Nilai Asesmen (Landscape)
    const recognizedMap = new Map(
      ((finalResult as any)?.recognizedCourses || []).map((rc: any) => [
        rc.courseId?.toString(),
        rc,
      ])
    );

    const allAssessmentCourses = clusters
      .flatMap((c) =>
        c.courses.map((mk: any) => {
          const rc: any = recognizedMap.get(mk.matkulId);
          return {
            kode: mk.kode,
            nama: mk.nama,
            sks: mk.sks,
            semester: mk.semester,
            klasterName: c.klasterName,
            penilaiName: c.penilai.name,
            nilaiHuruf: rc?.nilaiHuruf || mk.nilaiHuruf,
            nilaiAngka: rc?.nilaiAngka || mk.nilaiAngka,
            bobot: getGradeInfo(rc?.nilaiHuruf || mk.nilaiHuruf).bobot,
            jenisRekognisi: rc?.jenisRekognisi || "Perolehan SKS",
            sumber: rc?.sumber || "-",
          };
        })
      )
      .sort((a, b) => a.semester - b.semester || a.kode.localeCompare(b.kode));

    const totalAssessedSks = allAssessmentCourses.reduce((sum, c) => sum + c.sks, 0);
    const totalAssessedBobot = allAssessmentCourses.reduce((sum, c) => sum + c.bobot * c.sks, 0);

    return NextResponse.json({
      success: true,
      data: {
        student: {
          ...student,
          noReg,
          prodi,
          concentration: (profile as any)?.concentration || "-",
          periodeName,
        },
        profile,
        finalResult,
        sanggahans,
        plottings,
        documents: finalDocs,
        bundleDoc,
        skDocs,
        f02Items,
        clusters,
        penilais,
        allAssessmentCourses,
        assessmentSummary: {
          totalCourses: allAssessmentCourses.length,
          totalSks: totalAssessedSks,
          ipkRekognisi: totalAssessedSks > 0 ? Number((totalAssessedBobot / totalAssessedSks).toFixed(2)) : 0,
        },
      },
    });
  } catch (err: any) {
    console.error("Error loading bundle data:", err);
    return NextResponse.json({ message: err.message || "Internal server error" }, { status: 500 });
  }
}

export async function POST(req: Request, { params }: { params: Promise<{ mahasiswaId: string }> }) {
  const { response } = await requireAdmin();
  if (response) return response;

  try {
    const { mahasiswaId } = await params;
    if (!isValidObjectId(mahasiswaId)) {
      return NextResponse.json({ message: "ID mahasiswa tidak valid" }, { status: 400 });
    }
    await connectMongoDB();

    const bundleDoc = await RplDocument.findOne({ mahasiswaId, documentType: "BUNDLE", isLatestVersion: true });
    if (bundleDoc && (bundleDoc.status === "FINAL" || bundleDoc.status === "ARSIP")) {
      return NextResponse.json(
        { message: "Bundle sudah FINAL/ARSIP. Harap buat versi baru (Revisi) dari panel sebelumnya." },
        { status: 400 }
      );
    }
    if (!bundleDoc) {
      return NextResponse.json({ message: "Metadata BUNDLE belum di-generate." }, { status: 400 });
    }

    bundleDoc.status = "FINAL";
    bundleDoc.finalizedAt = new Date();
    await bundleDoc.save();

    return NextResponse.json({ success: true, message: "Bundle berhasil difinalisasi." });
  } catch (err: any) {
    return NextResponse.json({ message: err.message }, { status: 500 });
  }
}
