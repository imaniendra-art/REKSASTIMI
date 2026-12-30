import { NextRequest, NextResponse } from "next/server";
import { isValidObjectId } from "mongoose";
import { connectMongoDB } from "@/lib/mongodb";
import { requireAdmin } from "@/lib/admin-auth";
import { RplSkDocument } from "@/models/RplSkDocument";
import { RplSkLampiran } from "@/models/RplSkLampiran";
import { RplPeriodTeam } from "@/models/RplPeriodTeam";
import { Period } from "@/models/Period";
import { Klaster } from "@/models/Klaster";
import { KlasterMatkul } from "@/models/KlasterMatkul";
import { MataKuliah } from "@/models/MataKuliah";
import { PenilaiPlotting } from "@/models/PenilaiPlotting";
import { User } from "@/models/User";
import { ApplicantProfile } from "@/models/ApplicantProfile";
import { PenilaiProfile } from "@/models/PenilaiProfile";
import { RplFinalResult } from "@/models/RplFinalResult";
import { getPeriodPenilaiPool } from "@/lib/penilai-eligibility";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { response } = await requireAdmin();
  if (response) return response;

  try {
    const { id } = await params;
    if (!isValidObjectId(id)) {
      return NextResponse.json({ message: "ID SK tidak valid" }, { status: 400 });
    }
    await connectMongoDB();

    const sk = (await RplSkDocument.findById(id).lean()) as any;
    if (!sk) return NextResponse.json({ message: "SK tidak ditemukan" }, { status: 404 });

    const periodId = sk.periodId.toString();

    const [lampiran, period] = await Promise.all([
      RplSkLampiran.find({ skDocumentId: id }).sort({ order: 1 }).lean(),
      Period.findById(periodId).select("namaPeriode tahunAkademik semester").lean(),
    ]);

    let team: any[] = [];
    let selectedPenilai: any[] = [];
    let klastersWithMatkul: any[] = [];
    let plotting: any[] = [];
    let groupedByPenilai: any[] = [];
    let filterMahasiswaName: string | null = null;
    let finalResults: any[] = [];

    const filterMahasiswaId = req.nextUrl.searchParams.get("mahasiswaId");

    if (sk.skType === "SK_PENGELOLA_RPL") {
      const [teamDocs, pool] = await Promise.all([
        RplPeriodTeam.find({ periodId, isActive: true }).sort({ createdAt: 1 }).lean(),
        getPeriodPenilaiPool(periodId),
      ]);
      team = teamDocs;
      selectedPenilai = pool.filter((p) => p.isSelectedInPeriod);
    } else if (sk.skType === "SK_KEAHLIAN_PENILAI" || sk.skType === "SK_PENILAI_RPL") {
      const pool = await getPeriodPenilaiPool(periodId);
      selectedPenilai = pool.filter((p) => p.isSelectedInPeriod);
    } else if (sk.skType === "SK_PENETAPAN_KLASTER_MATKUL") {
      const [klasters, mappings] = await Promise.all([
        Klaster.find({ isActive: { $ne: false } }).select("namaKlaster deskripsi").sort({ namaKlaster: 1 }).lean(),
        KlasterMatkul.find().lean(),
      ]);
      const matkulIds = [...new Set((mappings as any[]).map((m) => m.matkulId?.toString()).filter(Boolean))];
      const matkuls = await MataKuliah.find({ _id: { $in: matkulIds } })
        .select("kode nama sks semester isRpl")
        .sort({ semester: 1, kode: 1 })
        .lean();
      const matkulMap = new Map<string, any>();
      for (const mk of matkuls as any[]) {
        matkulMap.set(mk._id.toString(), mk);
      }
      klastersWithMatkul = (klasters as any[]).map((k) => {
        const kId = k._id.toString();
        const courses = (mappings as any[])
          .filter((m) => m.klasterId?.toString() === kId)
          .map((m) => matkulMap.get(m.matkulId?.toString()))
          .filter(Boolean)
          .sort((a, b) => (a.semester || 0) - (b.semester || 0) || String(a.kode).localeCompare(String(b.kode)));
        const totalSks = courses.reduce((sum, c) => sum + (Number(c.sks) || 0), 0);
        return { _id: kId, namaKlaster: k.namaKlaster, deskripsi: k.deskripsi || "", courses, totalSks };
      });
    } else if (sk.skType === "SK_PENUGASAN_PENILAI") {
      const plotQuery: Record<string, unknown> = { status: { $in: ["Aktif", "Selesai"] } };
      if (filterMahasiswaId && isValidObjectId(filterMahasiswaId)) {
        plotQuery.mahasiswaId = filterMahasiswaId;
      }
      const plotDocs = await PenilaiPlotting.find(plotQuery)
        .sort({ assignedAt: -1 })
        .lean();
      const mIds = [...new Set((plotDocs as any[]).map((p) => p.mahasiswaId?.toString()).filter(Boolean))];
      const pIds = [...new Set((plotDocs as any[]).map((p) => p.penilaiId?.toString()).filter(Boolean))];
      const uIds = [...new Set([...mIds, ...pIds])];
      const kIds = [...new Set((plotDocs as any[]).map((p) => p.klasterId?.toString()).filter(Boolean))];

      const [users, klasters, penilaiProfiles, applicantProfiles] = await Promise.all([
        User.find({ _id: { $in: uIds } }).select("name username").lean(),
        Klaster.find({ _id: { $in: kIds } }).select("namaKlaster").lean(),
        PenilaiProfile.find({ userId: { $in: pIds } }).select("userId nidn jenisPenilai").lean(),
        ApplicantProfile.find({ userId: { $in: mIds } }).select("userId registrationNumber nim").lean(),
      ]);

      const userMap = new Map<string, any>((users as any[]).map((u) => [u._id.toString(), u]));
      const klasterMap = new Map<string, any>((klasters as any[]).map((k) => [k._id.toString(), k]));
      const pProfileMap = new Map<string, any>((penilaiProfiles as any[]).map((pp) => [pp.userId?.toString(), pp]));
      const aProfileMap = new Map<string, any>((applicantProfiles as any[]).map((ap) => [ap.userId?.toString(), ap]));

      if (filterMahasiswaId && userMap.has(filterMahasiswaId)) {
        filterMahasiswaName = userMap.get(filterMahasiswaId)?.name || null;
      }

      plotting = (plotDocs as any[]).map((p) => {
        const mId = p.mahasiswaId?.toString() || "";
        const pId = p.penilaiId?.toString() || "";
        const ap = aProfileMap.get(mId);
        const pp = pProfileMap.get(pId);
        return {
          _id: p._id.toString(),
          mahasiswaId: mId,
          mahasiswaNama: userMap.get(mId)?.name || "-",
          username: userMap.get(mId)?.username || "-",
          registrationNumber: ap?.registrationNumber || ap?.nim || "",
          klasterName: klasterMap.get(p.klasterId?.toString())?.namaKlaster || "-",
          penilaiId: pId,
          penilaiNama: userMap.get(pId)?.name || "-",
          penilaiNidn: pp?.nidn || "",
          jenisPenilai: pp?.jenisPenilai || "",
          status: p.status,
        };
      });

      const groupMap = new Map<string, { penilaiId: string; penilaiNama: string; penilaiNidn: string; jenisPenilai: string; items: any[] }>();
      for (const row of plotting) {
        const existing = groupMap.get(row.penilaiId);
        if (existing) {
          existing.items.push(row);
        } else {
          groupMap.set(row.penilaiId, {
            penilaiId: row.penilaiId,
            penilaiNama: row.penilaiNama,
            penilaiNidn: row.penilaiNidn,
            jenisPenilai: row.jenisPenilai,
            items: [row],
          });
        }
      }
      groupedByPenilai = [...groupMap.values()]
        .map((g) => ({
          ...g,
          items: g.items.sort(
            (a, b) => a.mahasiswaNama.localeCompare(b.mahasiswaNama) || a.klasterName.localeCompare(b.klasterName)
          ),
        }))
        .sort((a, b) => a.penilaiNama.localeCompare(b.penilaiNama));
    } else if (sk.skType === "BA_PLENO" || sk.skType === "SK_HASIL_RPL") {
      const results = await RplFinalResult.find({ periodId, statusFinalisasi: "FINAL" }).lean();
      const mIds = [...new Set((results as any[]).map((r) => r.mahasiswaId?.toString()).filter(Boolean))];
      const users = await User.find({ _id: { $in: mIds } }).select("name username").lean();
      const userMap = new Map<string, any>((users as any[]).map((u) => [u._id.toString(), u]));
      finalResults = (results as any[]).map((r) => ({
        ...r,
        mahasiswa: userMap.get(r.mahasiswaId?.toString()) || { name: "-", username: "-" },
      }));
    }

    return NextResponse.json({
      data: {
        sk,
        period,
        lampiran,
        team,
        selectedPenilai,
        klastersWithMatkul,
        plotting,
        groupedByPenilai,
        filterMahasiswaName,
        finalResults,
      },
    });
  } catch (error: any) {
    return NextResponse.json({ message: error.message }, { status: 500 });
  }
}
