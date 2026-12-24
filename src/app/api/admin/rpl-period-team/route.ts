import { NextRequest, NextResponse } from "next/server";
import { isValidObjectId } from "mongoose";
import { connectMongoDB } from "@/lib/mongodb";
import { getSession } from "@/lib/session";
import { RplPeriodTeam } from "@/models/RplPeriodTeam";

export const dynamic = "force-dynamic";

const ALLOWED_KATEGORI = new Set([
  "PENGARAH",
  "KOORDINATOR_RPL",
  "SEKRETARIS",
  "TIM_RPL",
  "KOMITE_RPL",
]);

export async function GET(req: NextRequest) {
  try {
    const session = await getSession();
    if (session?.role !== "admin") return NextResponse.json({ message: "Akses ditolak" }, { status: 403 });

    const periodId = req.nextUrl.searchParams.get("periodId");
    if (!periodId || !isValidObjectId(periodId)) {
      return NextResponse.json({ message: "periodId tidak valid" }, { status: 400 });
    }

    await connectMongoDB();
    const team = await RplPeriodTeam.find({ periodId }).sort({ createdAt: 1 }).lean();

    return NextResponse.json({ data: team });
  } catch (error: any) {
    return NextResponse.json({ message: error.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (session?.role !== "admin") return NextResponse.json({ message: "Akses ditolak" }, { status: 403 });

    const body = await req.json();
    const { periodId, nama, jabatanDalamTim, unsur, kategori, nidnNip, isActive } = body;

    if (!periodId || !nama || !jabatanDalamTim) {
      return NextResponse.json({ message: "Data tidak lengkap (nama dan jabatan wajib diisi)" }, { status: 400 });
    }

    await connectMongoDB();
    const validKategori = ALLOWED_KATEGORI.has(kategori) ? kategori : "TIM_RPL";

    const newTeamMember = await RplPeriodTeam.create({
      periodId,
      kategori: validKategori,
      nama: String(nama).trim(),
      nidnNip: nidnNip ? String(nidnNip).trim() : "",
      jabatanDalamTim: String(jabatanDalamTim).trim(),
      unsur: unsur ? String(unsur).trim() : "",
      isActive: isActive !== undefined ? isActive : true,
    });

    return NextResponse.json({ message: "Anggota tim berhasil ditambahkan", data: newTeamMember });
  } catch (error: any) {
    return NextResponse.json({ message: error.message }, { status: 500 });
  }
}

/**
 * Salin susunan Tim RPL & Komite RPL dari periode sebelumnya ke periode saat ini.
 */
export async function PUT(req: NextRequest) {
  try {
    const session = await getSession();
    if (session?.role !== "admin") return NextResponse.json({ message: "Akses ditolak" }, { status: 403 });

    const body = await req.json();
    const { periodId } = body;
    if (!periodId || !isValidObjectId(periodId)) {
      return NextResponse.json({ message: "periodId tidak valid" }, { status: 400 });
    }

    await connectMongoDB();
    const latestPrev = await RplPeriodTeam.findOne({ periodId: { $ne: periodId }, isActive: true })
      .sort({ createdAt: -1 })
      .select("periodId")
      .lean() as any;

    if (!latestPrev?.periodId) {
      return NextResponse.json({ message: "Tidak ditemukan susunan tim dari periode sebelumnya." }, { status: 404 });
    }

    const prevMembers = await RplPeriodTeam.find({ periodId: latestPrev.periodId, isActive: true }).lean();
    const existing = await RplPeriodTeam.find({ periodId }).select("nama jabatanDalamTim kategori").lean();
    const existingKeys = new Set(existing.map((e: any) => `${e.kategori}:${e.nama}:${e.jabatanDalamTim}`));

    const toInsert = (prevMembers as any[])
      .filter((m) => !existingKeys.has(`${m.kategori || "TIM_RPL"}:${m.nama}:${m.jabatanDalamTim}`))
      .map((m) => ({
        periodId,
        kategori: m.kategori || "TIM_RPL",
        nama: m.nama,
        nidnNip: m.nidnNip || "",
        jabatanDalamTim: m.jabatanDalamTim,
        unsur: m.unsur || "",
        isActive: true,
      }));

    if (toInsert.length > 0) {
      await RplPeriodTeam.insertMany(toInsert);
    }

    return NextResponse.json({
      message: `${toInsert.length} anggota tim disalin dari periode sebelumnya.`,
      copiedCount: toInsert.length,
    });
  } catch (error: any) {
    return NextResponse.json({ message: error.message }, { status: 500 });
  }
}
