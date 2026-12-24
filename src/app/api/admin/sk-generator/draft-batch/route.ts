import { NextRequest, NextResponse } from "next/server";
import { connectMongoDB } from "@/lib/mongodb";
import { getSession } from "@/lib/session";
import { Period } from "@/models/Period";
import { RplSkDocument } from "@/models/RplSkDocument";
import { RplPeriodTeam } from "@/models/RplPeriodTeam";
import {
  CHECKLIST_AWAL_PERIODE,
  generateSkNumberAwal,
  getDefaultDasarHukum,
  getDefaultDiktum,
  getDefaultKonsideran,
  getDefaultTitle,
} from "@/lib/rpl-sk";
import { syncPeriodPenilaiFromMappings } from "@/lib/penilai-eligibility";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (session?.role !== "admin") return NextResponse.json({ message: "Akses ditolak" }, { status: 403 });

    const body = await req.json().catch(() => ({}));
    await connectMongoDB();

    let period: any = null;
    if (body?.periodId) {
      period = await Period.findById(body.periodId).lean();
    } else {
      period = await Period.findOne({ isActive: true }).lean();
    }

    if (!period?._id) {
      return NextResponse.json({ message: "Tidak ada periode aktif." }, { status: 400 });
    }

    const periodId = period._id.toString();
    const year = period.tahunAkademik ? String(period.tahunAkademik).split("/")[0] : String(new Date().getFullYear());

    const existingDocs = await RplSkDocument.find({
      periodId,
      skType: { $in: CHECKLIST_AWAL_PERIODE },
      status: { $in: ["DRAFT", "FINAL"] },
    })
      .select("skType")
      .lean();
    const existingTypes = new Set(existingDocs.map((d: any) => d.skType));

    const missingTypes = CHECKLIST_AWAL_PERIODE.filter((t) => !existingTypes.has(t));
    if (missingTypes.length === 0) {
      return NextResponse.json({
        message: "Seluruh 6 SK awal periode sudah tersedia.",
        createdCount: 0,
      });
    }

    const created: any[] = [];
    for (const skType of missingTypes) {
      const previousSk = (await RplSkDocument.findOne({
        skType,
        periodId: { $ne: periodId },
        status: { $in: ["FINAL", "DRAFT"] },
      })
        .sort({ finalizedAt: -1, createdAt: -1 })
        .lean()) as any;

      const doc = await RplSkDocument.create({
        periodId,
        skType,
        skNumber: generateSkNumberAwal(),
        manualNumberOverride: false,
        title: previousSk?.title || getDefaultTitle(skType, year),
        konsideranMenimbang: previousSk?.konsideranMenimbang?.length
          ? previousSk.konsideranMenimbang
          : getDefaultKonsideran(skType),
        dasarHukum: previousSk?.dasarHukum?.length ? previousSk.dasarHukum : getDefaultDasarHukum(skType),
        diktumMenetapkan: previousSk?.diktumMenetapkan?.length
          ? previousSk.diktumMenetapkan
          : getDefaultDiktum(skType),
        signers: Array.isArray(previousSk?.signers) ? previousSk.signers : [],
        signerName: previousSk?.signerName || "",
        signerTitle: previousSk?.signerTitle || "Ketua STIMI YAPMI Makassar",
        signerNidn: previousSk?.signerNidn || "",
        status: "DRAFT",
        createdBy: session.id,
      });
      created.push(doc);
    }

    // Sinkronkan penilai awal dari master mapping jika belum ada pilihan di periode ini
    const syncRes = await syncPeriodPenilaiFromMappings(periodId, { initializeIfEmpty: true });

    // Salin tim RPL & Komite dari periode sebelumnya jika masih kosong
    let copiedTeamCount = 0;
    const currentTeamCount = await RplPeriodTeam.countDocuments({ periodId });
    if (currentTeamCount === 0) {
      const latestPrev = (await RplPeriodTeam.findOne({ periodId: { $ne: periodId }, isActive: true })
        .sort({ createdAt: -1 })
        .select("periodId")
        .lean()) as any;
      if (latestPrev?.periodId) {
        const prevMembers = await RplPeriodTeam.find({ periodId: latestPrev.periodId, isActive: true }).lean();
        if (prevMembers.length > 0) {
          await RplPeriodTeam.insertMany(
            (prevMembers as any[]).map((m) => ({
              periodId,
              kategori: m.kategori || "TIM_RPL",
              nama: m.nama,
              nidnNip: m.nidnNip || "",
              jabatanDalamTim: m.jabatanDalamTim,
              unsur: m.unsur || "",
              isActive: true,
            }))
          );
          copiedTeamCount = prevMembers.length;
        }
      }
    }

    return NextResponse.json({
      message: `${created.length} draft SK awal periode berhasil dibuat.`,
      createdCount: created.length,
      syncedPenilaiCount: syncRes.synced,
      copiedTeamCount,
    });
  } catch (error: any) {
    return NextResponse.json({ message: error.message }, { status: 500 });
  }
}
