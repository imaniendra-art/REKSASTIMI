import { NextRequest, NextResponse } from "next/server";
import { connectMongoDB } from "@/lib/mongodb";
import { getSession } from "@/lib/session";
import { RplSkDocument } from "@/models/RplSkDocument";
import { RplPeriodTeam } from "@/models/RplPeriodTeam";
import {
  getDefaultTitle,
  getDefaultKonsideran,
  getDefaultDasarHukum,
  getDefaultDiktum,
  generateSkNumberAwal,
  SkType,
} from "@/lib/rpl-sk";
import { syncPeriodPenilaiFromMappings } from "@/lib/penilai-eligibility";
import { Period } from "@/models/Period";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (session?.role !== "admin") return NextResponse.json({ message: "Akses ditolak" }, { status: 403 });

    const body = await req.json();
    const { periodId, skType, skNumber, manualNumberOverride } = body;

    if (!periodId || !skType) {
      return NextResponse.json({ message: "periodId dan skType diperlukan" }, { status: 400 });
    }

    await connectMongoDB();

    const existing = await RplSkDocument.findOne({ periodId, skType, status: { $in: ["DRAFT", "FINAL"] } });
    if (existing) {
      return NextResponse.json(
        { message: "Draft atau SK Final sudah ada untuk tipe ini di periode berjalan.", data: existing },
        { status: 400 }
      );
    }

    const [period, previousSk] = await Promise.all([
      Period.findById(periodId).lean() as Promise<any>,
      RplSkDocument.findOne({
        skType,
        periodId: { $ne: periodId },
        status: { $in: ["FINAL", "DRAFT"] },
      })
        .sort({ finalizedAt: -1, createdAt: -1 })
        .lean() as Promise<any>,
    ]);

    const year = period?.tahunAkademik ? String(period.tahunAkademik).split("/")[0] : String(new Date().getFullYear());

    const copiedFromPrevious = Boolean(previousSk);
    const title = previousSk?.title || getDefaultTitle(skType as SkType, year);
    const konsideranMenimbang = previousSk?.konsideranMenimbang?.length
      ? previousSk.konsideranMenimbang
      : getDefaultKonsideran(skType as SkType);
    const dasarHukum = previousSk?.dasarHukum?.length
      ? previousSk.dasarHukum
      : getDefaultDasarHukum(skType as SkType);
    const diktumMenetapkan = previousSk?.diktumMenetapkan?.length
      ? previousSk.diktumMenetapkan
      : getDefaultDiktum(skType as SkType);
    const signers = Array.isArray(previousSk?.signers) ? previousSk.signers : [];

    // Jika SK Pengelola / Keahlian Penilai, siapkan pilihan penilai awal dari master jika masih kosong
    let syncedPenilaiCount = 0;
    if (skType === "SK_PENGELOLA_RPL" || skType === "SK_KEAHLIAN_PENILAI" || skType === "SK_PENILAI_RPL") {
      const syncResult = await syncPeriodPenilaiFromMappings(periodId, { initializeIfEmpty: true });
      syncedPenilaiCount = syncResult.synced;
    }

    // Jika SK Pengelola dan tim periode ini masih kosong, salin susunan Tim RPL & Komite dari periode sebelumnya
    let copiedTeamCount = 0;
    if (skType === "SK_PENGELOLA_RPL") {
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
    }

    const newDraft = await RplSkDocument.create({
      periodId,
      skType,
      skNumber: skNumber || generateSkNumberAwal(),
      manualNumberOverride: manualNumberOverride || false,
      title,
      konsideranMenimbang,
      dasarHukum,
      diktumMenetapkan,
      signers,
      signerName: previousSk?.signerName || "",
      signerTitle: previousSk?.signerTitle || "Ketua STIMI YAPMI Makassar",
      signerNidn: previousSk?.signerNidn || "",
      status: "DRAFT",
      createdBy: session.id,
    });

    const extras = [
      copiedFromPrevious ? "disalin dari periode sebelumnya" : "",
      copiedTeamCount > 0 ? `${copiedTeamCount} anggota tim disalin` : "",
      syncedPenilaiCount > 0 ? `${syncedPenilaiCount} penilai disiapkan` : "",
    ].filter(Boolean);

    return NextResponse.json({
      message: extras.length > 0 ? `Draft SK berhasil dibuat (${extras.join(", ")})` : "Draft SK berhasil dibuat",
      data: newDraft,
      copiedFromPrevious,
      copiedTeamCount,
      syncedPenilaiCount,
    });
  } catch (error: any) {
    return NextResponse.json({ message: error.message }, { status: 500 });
  }
}
