import { NextRequest, NextResponse } from "next/server";
import mongoose, { isValidObjectId } from "mongoose";
import { connectMongoDB } from "@/lib/mongodb";
import { getSession } from "@/lib/session";
import { RplPeriodPenilai } from "@/models/RplPeriodPenilai";
import { User } from "@/models/User";
import { PenilaiKlaster } from "@/models/PenilaiKlaster";
import { getPeriodPenilaiPool } from "@/lib/penilai-eligibility";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const session = await getSession();
    if (session?.role !== "admin") return NextResponse.json({ message: "Akses ditolak" }, { status: 403 });

    const periodId = req.nextUrl.searchParams.get("periodId");
    const includeMaster = req.nextUrl.searchParams.get("includeMaster") === "1";
    if (!periodId || !isValidObjectId(periodId)) {
      return NextResponse.json({ message: "periodId tidak valid" }, { status: 400 });
    }

    await connectMongoDB();

    const [penilaiList, pool] = await Promise.all([
      RplPeriodPenilai.find({ periodId })
        .populate("penilaiId", "name username email")
        .populate("klasterIds", "namaKlaster")
        .sort({ createdAt: 1 })
        .lean(),
      includeMaster ? getPeriodPenilaiPool(periodId) : Promise.resolve(null),
    ]);

    return NextResponse.json({
      data: penilaiList,
      ...(pool ? { pool } : {}),
    });
  } catch (error: any) {
    return NextResponse.json({ message: error.message }, { status: 500 });
  }
}

/**
 * Simpan pilihan checkbox penilai aktif untuk periode berjalan (bulk upsert).
 * Master data penilai & mapping klaster (PenilaiKlaster) tetap utuh.
 */
export async function PUT(req: NextRequest) {
  try {
    const session = await getSession();
    if (session?.role !== "admin") return NextResponse.json({ message: "Akses ditolak" }, { status: 403 });

    const body = await req.json();
    const { periodId, selected } = body as {
      periodId?: string;
      selected?: Array<{ penilaiId: string; peranDalamTim?: string; jenisPenilai?: string }>;
    };

    if (!periodId || !isValidObjectId(periodId) || !Array.isArray(selected)) {
      return NextResponse.json({ message: "periodId dan daftar selected wajib diisi" }, { status: 400 });
    }

    await connectMongoDB();
    const periodObjId = new mongoose.Types.ObjectId(periodId);

    const selectedMap = new Map<string, { peranDalamTim: string; jenisPenilai?: string }>();
    for (const item of selected) {
      if (item?.penilaiId && isValidObjectId(item.penilaiId)) {
        selectedMap.set(item.penilaiId, {
          peranDalamTim: (item.peranDalamTim || "Anggota").trim() || "Anggota",
          jenisPenilai: item.jenisPenilai,
        });
      }
    }

    const [allMappings, existingEntries] = await Promise.all([
      PenilaiKlaster.find({ isActive: { $ne: false } }).select("penilaiId klasterId").lean(),
      RplPeriodPenilai.find({ periodId: periodObjId }).select("penilaiId").lean(),
    ]);

    const klasterMap = new Map<string, mongoose.Types.ObjectId[]>();
    for (const m of allMappings as any[]) {
      const pId = m.penilaiId?.toString();
      if (!pId || !m.klasterId) continue;
      const list = klasterMap.get(pId) ?? [];
      list.push(m.klasterId);
      klasterMap.set(pId, list);
    }

    const bulkOps: any[] = [];
    for (const [pId, meta] of selectedMap.entries()) {
      const klasterIds = klasterMap.get(pId) ?? [];
      bulkOps.push({
        updateOne: {
          filter: { periodId: periodObjId, penilaiId: new mongoose.Types.ObjectId(pId) },
          update: {
            $set: {
              klasterIds,
              isActive: true,
              notes: meta.peranDalamTim,
              ...(meta.jenisPenilai ? { jenisPenilai: meta.jenisPenilai } : {}),
            },
            $setOnInsert: { isEligibleForPlotting: false },
          },
          upsert: true,
        },
      });
    }

    for (const entry of existingEntries as any[]) {
      const pId = entry.penilaiId?.toString();
      if (pId && !selectedMap.has(pId)) {
        bulkOps.push({
          updateOne: {
            filter: { periodId: periodObjId, penilaiId: new mongoose.Types.ObjectId(pId) },
            update: { $set: { isActive: false } },
          },
        });
      }
    }

    if (bulkOps.length > 0) {
      await RplPeriodPenilai.bulkWrite(bulkOps);
    }

    const pool = await getPeriodPenilaiPool(periodId);
    return NextResponse.json({
      message: `${selectedMap.size} penilai aktif disimpan untuk periode berjalan.`,
      pool,
    });
  } catch (error: any) {
    return NextResponse.json({ message: error.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (session?.role !== "admin") return NextResponse.json({ message: "Akses ditolak" }, { status: 403 });

    const body = await req.json();
    const { periodId, penilaiId, jenisPenilai, klasterIds, isActive, notes } = body;

    if (!periodId || !penilaiId) {
      return NextResponse.json({ message: "periodId dan penilaiId diperlukan" }, { status: 400 });
    }

    await connectMongoDB();

    const user = await User.findById(penilaiId);
    if (!user || user.role !== "penilai") {
      return NextResponse.json({ message: "User tidak ditemukan atau bukan penilai" }, { status: 400 });
    }

    const existing = await RplPeriodPenilai.findOne({ periodId, penilaiId });
    if (existing) {
      existing.isActive = isActive !== undefined ? isActive : true;
      if (jenisPenilai) existing.jenisPenilai = jenisPenilai;
      if (Array.isArray(klasterIds)) existing.klasterIds = klasterIds;
      if (notes !== undefined) existing.notes = notes;
      await existing.save();
      return NextResponse.json({ message: "Data penilai periode diperbarui", data: existing });
    }

    const newPenilai = await RplPeriodPenilai.create({
      periodId,
      penilaiId,
      jenisPenilai: jenisPenilai || "Internal",
      klasterIds: klasterIds || [],
      isActive: isActive !== undefined ? isActive : true,
      notes: notes || "Anggota",
      isEligibleForPlotting: false,
    });

    return NextResponse.json({ message: "Penilai berhasil ditambahkan ke periode", data: newPenilai });
  } catch (error: any) {
    return NextResponse.json({ message: error.message }, { status: 500 });
  }
}
