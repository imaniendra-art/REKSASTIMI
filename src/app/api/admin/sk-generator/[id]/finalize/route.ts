import { NextRequest, NextResponse } from "next/server";
import { connectMongoDB } from "@/lib/mongodb";
import { getSession } from "@/lib/session";
import { RplSkDocument } from "@/models/RplSkDocument";
import { RplPeriodPenilai } from "@/models/RplPeriodPenilai";
import { RplPeriodTeam } from "@/models/RplPeriodTeam";
import { Klaster } from "@/models/Klaster";
import { getPeriodSkLegalStatus, syncPeriodPenilaiFromMappings } from "@/lib/penilai-eligibility";

export const dynamic = "force-dynamic";

const SK_REQUIRING_FINAL_AWAL = new Set([
  "SK_PENUGASAN_PENILAI",
  "BA_PLENO",
  "SK_HASIL_RPL",
]);

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const session = await getSession();
    if (session?.role !== "admin") return NextResponse.json({ message: "Akses ditolak" }, { status: 403 });

    const { id } = await params;
    await connectMongoDB();

    const sk = await RplSkDocument.findById(id);
    if (!sk) return NextResponse.json({ message: "SK tidak ditemukan" }, { status: 404 });

    if (sk.status === "FINAL") {
      return NextResponse.json({ message: "SK sudah difinalisasi" }, { status: 400 });
    }

    if (!sk.skNumber || sk.skNumber.trim() === "" || sk.skNumber.trim() === "-") {
      return NextResponse.json({ message: "Nomor SK wajib diisi dan tidak boleh default strip (-)." }, { status: 400 });
    }
    if (!sk.title || sk.title.trim() === "") {
      return NextResponse.json({ message: "Judul SK wajib diisi." }, { status: 400 });
    }

    // Hard gate hilir: SK Penugasan, BA Pleno, dan SK Hasil wajib menunggu SK Pengelola & SK Keahlian Penilai FINAL
    if (SK_REQUIRING_FINAL_AWAL.has(sk.skType)) {
      const legal = await getPeriodSkLegalStatus(sk.periodId.toString());
      if (!legal.isPengelolaFinal || !legal.isKeahlianFinal) {
        const missing = [
          !legal.isPengelolaFinal ? "SK Tim Pengelola RPL" : "",
          !legal.isKeahlianFinal ? "SK Keahlian & Pemetaan Klaster Penilai RPL" : "",
        ].filter(Boolean);
        return NextResponse.json(
          { message: `Gagal Finalisasi: ${missing.join(" dan ")} periode ini wajib difinalisasi terlebih dahulu.` },
          { status: 400 }
        );
      }
    }

    // Validasi SK Pengelola RPL (3 Pilar: Tim RPL, Tim Penilai Periode, Komite RPL)
    if (sk.skType === "SK_PENGELOLA_RPL") {
      await syncPeriodPenilaiFromMappings(sk.periodId.toString());
      const [teamCount, activePenilai] = await Promise.all([
        RplPeriodTeam.countDocuments({ periodId: sk.periodId, isActive: true }),
        RplPeriodPenilai.find({ periodId: sk.periodId, isActive: true }).lean(),
      ]);

      if (teamCount === 0) {
        return NextResponse.json(
          { message: "Gagal Finalisasi: Anggota Tim RPL / Komite RPL periode ini belum diisi." },
          { status: 400 }
        );
      }
      if (activePenilai.length === 0) {
        return NextResponse.json(
          { message: "Gagal Finalisasi: Belum ada Tim Penilai yang dipilih aktif untuk periode ini." },
          { status: 400 }
        );
      }
    }

    // Validasi SK Penetapan Klaster Mata Kuliah
    if (sk.skType === "SK_PENETAPAN_KLASTER_MATKUL") {
      const klasterCount = await Klaster.countDocuments({ isActive: { $ne: false } });
      if (klasterCount === 0) {
        return NextResponse.json(
          { message: "Gagal Finalisasi: Belum ada klaster mata kuliah aktif di sistem." },
          { status: 400 }
        );
      }
    }

    // Validasi SK Keahlian Penilai (dan legacy SK_PENILAI_RPL)
    if (sk.skType === "SK_KEAHLIAN_PENILAI" || sk.skType === "SK_PENILAI_RPL") {
      await syncPeriodPenilaiFromMappings(sk.periodId.toString());
      const penilaiList = await RplPeriodPenilai.find({ periodId: sk.periodId, isActive: true }).lean();
      if (penilaiList.length === 0) {
        return NextResponse.json(
          { message: "Gagal Finalisasi: Belum ada penilai aktif yang dipilih untuk periode ini." },
          { status: 400 }
        );
      }
      for (const p of penilaiList) {
        if (!p.klasterIds || p.klasterIds.length === 0) {
          return NextResponse.json(
            { message: "Gagal Finalisasi: Terdapat penilai aktif periode yang belum dipetakan ke Klaster Bidang Ilmu." },
            { status: 400 }
          );
        }
      }
    }

    sk.status = "FINAL";
    sk.finalizedBy = session.id as any;
    sk.finalizedAt = new Date();
    sk.effectiveDate = sk.effectiveDate || new Date();

    sk.dataSnapshot = {
      title: sk.title,
      skNumber: sk.skNumber,
      menimbang: sk.konsideranMenimbang,
      mengingat: sk.dasarHukum,
      menetapkan: sk.diktumMenetapkan,
      signerName: sk.signerName,
      signerTitle: sk.signerTitle,
      signerNidn: sk.signerNidn,
      signers: sk.signers,
    };

    await sk.save();

    if (sk.skType === "SK_PENGELOLA_RPL") {
      await Promise.all([
        RplPeriodTeam.updateMany({ periodId: sk.periodId, isActive: true }, { $set: { skDocumentId: sk._id } }),
        RplPeriodPenilai.updateMany({ periodId: sk.periodId, isActive: true }, { $set: { skDocumentId: sk._id } }),
      ]);
    } else if (sk.skType === "SK_KEAHLIAN_PENILAI" || sk.skType === "SK_PENILAI_RPL") {
      await RplPeriodPenilai.updateMany(
        { periodId: sk.periodId, isActive: true },
        { $set: { skDocumentId: sk._id, isEligibleForPlotting: true } }
      );
    }

    return NextResponse.json({ message: "SK berhasil difinalisasi", data: sk });
  } catch (error: any) {
    return NextResponse.json({ message: error.message }, { status: 500 });
  }
}
