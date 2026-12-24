import { NextRequest, NextResponse } from "next/server";
import { connectMongoDB } from "@/lib/mongodb";
import { getSession } from "@/lib/session";
import { RplSkDocument } from "@/models/RplSkDocument";
import { Period } from "@/models/Period";
import { CHECKLIST_AWAL_PERIODE, CHECKLIST_HILIR_PERIODE } from "@/lib/rpl-sk";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const session = await getSession();
    if (session?.role !== "admin") return NextResponse.json({ message: "Akses ditolak" }, { status: 403 });

    await connectMongoDB();

    let periodId = req.nextUrl.searchParams.get("periodId");
    let activePeriod: any = null;

    if (!periodId) {
      activePeriod = await Period.findOne({ isActive: true }).lean();
      if (activePeriod) {
        periodId = activePeriod._id.toString();
      } else {
        return NextResponse.json({ message: "Tidak ada periode aktif dan periodId tidak diberikan" }, { status: 400 });
      }
    } else {
      activePeriod = await Period.findById(periodId).lean();
    }

    const skList = await RplSkDocument.find({ periodId }).sort({ createdAt: -1 }).lean();

    const checklistStatus: Record<string, string> = {};
    let belumAda = 0;

    for (const skType of CHECKLIST_AWAL_PERIODE) {
      const existing = skList.find((sk: any) => sk.skType === skType && sk.status !== "DIBATALKAN");
      if (existing) {
        checklistStatus[skType] = existing.status;
      } else {
        checklistStatus[skType] = "Belum Ada";
        belumAda++;
      }
    }

    const hilirStatus: Record<string, string> = {};
    for (const skType of CHECKLIST_HILIR_PERIODE) {
      const existing = skList.find((sk: any) => sk.skType === skType && sk.status !== "DIBATALKAN");
      hilirStatus[skType] = existing ? existing.status : "Belum Ada";
    }

    return NextResponse.json({
      data: {
        period: activePeriod
          ? { _id: activePeriod._id, namaPeriode: activePeriod.namaPeriode, tahunAkademik: activePeriod.tahunAkademik }
          : null,
        skList,
        checklistStatus,
        hilirStatus,
        summary: {
          total: skList.length,
          draft: skList.filter((sk: any) => sk.status === "DRAFT").length,
          final: skList.filter((sk: any) => sk.status === "FINAL").length,
          perluRevisi: skList.filter((sk: any) => sk.status === "REVISI").length,
          belumAdaAwalPeriode: belumAda,
        },
      },
    });
  } catch (error: any) {
    return NextResponse.json({ message: error.message }, { status: 500 });
  }
}
