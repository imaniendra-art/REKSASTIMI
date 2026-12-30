import { connectMongoDB } from "@/lib/mongodb";
import { RplPeriodPenilai } from "@/models/RplPeriodPenilai";
import { RplSkDocument } from "@/models/RplSkDocument";
import { User } from "@/models/User";
import { PenilaiPlotting } from "@/models/PenilaiPlotting";
import { PenilaiProfile } from "@/models/PenilaiProfile";
import { PenilaiKlaster } from "@/models/PenilaiKlaster";
import { Klaster } from "@/models/Klaster";
import mongoose from "mongoose";

export function normalizeObjectId(value: unknown): string {
  if (!value) return "";
  if (typeof value === "string") return value;
  if (value instanceof mongoose.Types.ObjectId) return value.toString();
  if (typeof value === "object" && value !== null && "_id" in value) {
    return normalizeObjectId((value as { _id?: unknown })._id);
  }
  return String(value);
}

function toObjectId(value: string) {
  return mongoose.Types.ObjectId.isValid(value) ? new mongoose.Types.ObjectId(value) : value;
}

/**
 * Ambil seluruh master penilai aktif beserta klaster keahliannya (PenilaiKlaster)
 * dan status pemilihannya pada periode tertentu (RplPeriodPenilai).
 */
export async function getPeriodPenilaiPool(periodId: string) {
  await connectMongoDB();
  const normalizedPeriodId = normalizeObjectId(periodId);
  const periodObjId = toObjectId(normalizedPeriodId);

  const [users, profiles, mappings, klasters, periodEntries] = await Promise.all([
    User.find({ role: "penilai", status: "aktif" }).select("name username email").sort({ name: 1 }).lean(),
    PenilaiProfile.find({ isActive: { $ne: false } })
      .select("userId nidn jenisPenilai bidangKeahlian prodiKeilmuan instansi scanTtdUrl")
      .lean(),
    PenilaiKlaster.find({ isActive: { $ne: false } }).select("penilaiId klasterId").lean(),
    Klaster.find({ isActive: { $ne: false } }).select("namaKlaster").sort({ namaKlaster: 1 }).lean(),
    RplPeriodPenilai.find({ periodId: periodObjId }).lean(),
  ]);

  const profileMap = new Map<string, any>();
  for (const p of profiles as any[]) {
    profileMap.set(normalizeObjectId(p.userId), p);
  }

  const klasterNameMap = new Map<string, string>();
  for (const k of klasters as any[]) {
    klasterNameMap.set(normalizeObjectId(k._id), k.namaKlaster);
  }

  const mappingByPenilai = new Map<string, Array<{ _id: string; namaKlaster: string }>>();
  for (const m of mappings as any[]) {
    const pId = normalizeObjectId(m.penilaiId);
    const kId = normalizeObjectId(m.klasterId);
    const namaKlaster = klasterNameMap.get(kId);
    if (!pId || !kId || !namaKlaster) continue;
    const arr = mappingByPenilai.get(pId) ?? [];
    if (!arr.some((x) => x._id === kId)) {
      arr.push({ _id: kId, namaKlaster });
    }
    mappingByPenilai.set(pId, arr);
  }

  const entryMap = new Map<string, any>();
  for (const e of periodEntries as any[]) {
    entryMap.set(normalizeObjectId(e.penilaiId), e);
  }

  return (users as any[])
    .filter((u) => profileMap.has(normalizeObjectId(u._id)))
    .map((u) => {
      const id = normalizeObjectId(u._id);
      const profile = profileMap.get(id);
      const entry = entryMap.get(id);
      const mappedKlasters = mappingByPenilai.get(id) ?? [];

      return {
        penilaiId: id,
        name: u.name,
        username: u.username,
        email: u.email,
        nidn: profile?.nidn || "",
        jenisPenilai: entry?.jenisPenilai || profile?.jenisPenilai || "Internal",
        bidangKeahlian: profile?.bidangKeahlian || profile?.prodiKeilmuan || "",
        instansi: profile?.instansi || "STIMI YAPMI Makassar",
        scanTtdUrl: profile?.scanTtdUrl || "",
        klasters: mappedKlasters,
        isSelectedInPeriod: Boolean(entry?.isActive),
        peranDalamTim: entry?.notes || "Anggota",
        isEligibleForPlotting: Boolean(entry?.isEligibleForPlotting),
        periodEntryId: entry?._id ? normalizeObjectId(entry._id) : null,
      };
    });
}

/**
 * Sinkronkan klasterIds pada entri RplPeriodPenilai dari sumber kebenaran PenilaiKlaster.
 * - Jika periode belum punya pilihan penilai sama sekali, hanya lakukan sync saat `initializeIfEmpty = true`.
 * - Pilihan `isActive` per periode yang sudah ditentukan admin TIDAK ditimpa.
 */
export async function syncPeriodPenilaiFromMappings(
  periodId: string,
  options?: { initializeIfEmpty?: boolean }
) {
  await connectMongoDB();
  const normalizedPeriodId = normalizeObjectId(periodId);
  if (!normalizedPeriodId) return { synced: 0, initialized: false };

  const periodObjId = toObjectId(normalizedPeriodId);

  const [activeUsers, activeProfiles, activeMappings, existingEntries] = await Promise.all([
    User.find({ role: "penilai", status: "aktif" }).select("_id").lean(),
    PenilaiProfile.find({ isActive: { $ne: false } }).select("userId jenisPenilai").lean(),
    PenilaiKlaster.find({ isActive: { $ne: false } }).select("penilaiId klasterId").lean(),
    RplPeriodPenilai.find({ periodId: periodObjId }).select("penilaiId isActive").lean(),
  ]);

  const activeUserSet = new Set(activeUsers.map((u: any) => normalizeObjectId(u._id)));
  const profileMap = new Map<string, any>();
  for (const p of activeProfiles as any[]) {
    profileMap.set(normalizeObjectId(p.userId), p);
  }

  const klasterMap = new Map<string, string[]>();
  for (const m of activeMappings as any[]) {
    const pId = normalizeObjectId(m.penilaiId);
    const kId = normalizeObjectId(m.klasterId);
    if (!pId || !kId || !activeUserSet.has(pId) || !profileMap.has(pId)) continue;
    const list = klasterMap.get(pId) ?? [];
    if (!list.includes(kId)) list.push(kId);
    klasterMap.set(pId, list);
  }

  const bulkOps: any[] = [];
  let synced = 0;

  if (existingEntries.length > 0) {
    // Hanya perbarui klasterIds & jenisPenilai tanpa mengubah isActive pilihan admin
    for (const entry of existingEntries as any[]) {
      const pId = normalizeObjectId(entry.penilaiId);
      const klasterIds = klasterMap.get(pId) ?? [];
      const profile = profileMap.get(pId);
      bulkOps.push({
        updateOne: {
          filter: { periodId: periodObjId, penilaiId: toObjectId(pId) },
          update: {
            $set: {
              klasterIds: klasterIds.map((kId) => toObjectId(kId)),
              ...(profile?.jenisPenilai ? { jenisPenilai: profile.jenisPenilai } : {}),
            },
          },
        },
      });
      synced++;
    }
  } else if (options?.initializeIfEmpty) {
    for (const [pId, klasterIds] of klasterMap.entries()) {
      const profile = profileMap.get(pId);
      bulkOps.push({
        updateOne: {
          filter: { periodId: periodObjId, penilaiId: toObjectId(pId) },
          update: {
            $set: {
              klasterIds: klasterIds.map((kId) => toObjectId(kId)),
              jenisPenilai: profile?.jenisPenilai || "Internal",
              isActive: true,
              notes: "Anggota",
            },
            $setOnInsert: { isEligibleForPlotting: false },
          },
          upsert: true,
        },
      });
      synced++;
    }
  }

  if (bulkOps.length > 0) {
    await RplPeriodPenilai.bulkWrite(bulkOps);
  }

  return { synced, initialized: existingEntries.length === 0 && Boolean(options?.initializeIfEmpty) };
}

/**
 * Cek kelengkapan legal SK awal untuk plotting/penugasan pada periode tertentu.
 */
export async function getPeriodSkLegalStatus(periodId: string) {
  await connectMongoDB();
  const periodObjId = toObjectId(normalizeObjectId(periodId));

  const sks = await RplSkDocument.find({
    periodId: periodObjId,
    skType: { $in: ["SK_PENGELOLA_RPL", "SK_KEAHLIAN_PENILAI", "SK_PENILAI_RPL"] },
    status: "FINAL",
  })
    .select("skType")
    .lean();

  const finalTypes = new Set(sks.map((s: any) => s.skType));
  const isPengelolaFinal = finalTypes.has("SK_PENGELOLA_RPL");
  const isKeahlianFinal = finalTypes.has("SK_KEAHLIAN_PENILAI") || finalTypes.has("SK_PENILAI_RPL");

  return {
    isPengelolaFinal,
    isKeahlianFinal,
    isSkFinal: isPengelolaFinal && isKeahlianFinal,
  };
}

/**
 * Mendapatkan daftar penilai aktif yang ter-mapping pada klaster bidang ilmu tertentu.
 * Jika admin sudah memilih penilai khusus di periode ini (RplPeriodPenilai), maka hanya
 * penilai yang dicentang aktif untuk periode tersebut yang ditawarkan.
 */
export async function getEligiblePenilaiForKlaster(periodId: string, klasterId: string) {
  await connectMongoDB();
  const normalizedPeriodId = normalizeObjectId(periodId);
  const normalizedKlasterId = normalizeObjectId(klasterId);
  const periodObjId = toObjectId(normalizedPeriodId);
  const klasterObjId = toObjectId(normalizedKlasterId);

  const [skStatus, activeMappings, periodEntries] = await Promise.all([
    getPeriodSkLegalStatus(normalizedPeriodId),
    PenilaiKlaster.find({
      klasterId: klasterObjId,
      isActive: { $ne: false },
    }).select("penilaiId").lean(),
    RplPeriodPenilai.find({ periodId: periodObjId }).select("penilaiId isActive").lean(),
  ]);

  const hasPeriodSelection = periodEntries.length > 0;
  const activeInPeriodSet = new Set(
    (periodEntries as any[])
      .filter((e) => e.isActive)
      .map((e) => normalizeObjectId(e.penilaiId))
  );

  let mappedIds = activeMappings.map((m: any) => normalizeObjectId(m.penilaiId));
  if (hasPeriodSelection) {
    mappedIds = mappedIds.filter((id) => activeInPeriodSet.has(id));
  }

  if (mappedIds.length === 0) {
    return { ...skStatus, eligiblePenilai: [] };
  }

  const mappedObjIds = mappedIds.map((id) => toObjectId(id));
  const [users, activeProfiles] = await Promise.all([
    User.find({
      _id: { $in: mappedObjIds },
      role: "penilai",
      status: "aktif",
    }).select("name username email").lean(),
    PenilaiProfile.find({
      userId: { $in: mappedObjIds },
      isActive: { $ne: false },
    }).select("userId jenisPenilai bidangKeahlian").lean(),
  ]);

  const profileMap = new Map<string, any>();
  for (const p of activeProfiles as any[]) {
    profileMap.set(normalizeObjectId(p.userId), p);
  }

  const eligiblePenilai = [];
  for (const user of users as any[]) {
    const userId = normalizeObjectId(user._id);
    const profile = profileMap.get(userId);
    if (!profile) continue;

    eligiblePenilai.push({
      _id: user._id,
      name: user.name,
      username: user.username,
      email: user.email,
      jenisPenilai: profile.jenisPenilai || "Internal",
      bidangKeahlian: profile.bidangKeahlian || "",
    });
  }

  return { ...skStatus, eligiblePenilai };
}

/**
 * Validasi backend untuk memastikan SK Tim Pengelola RPL dan SK Keahlian Penilai
 * sudah berstatus FINAL serta penilai aktif dan ter-mapping ke klaster yang dipilih.
 */
export async function assertPenilaiEligible({ periodId, klasterId, penilaiId }: { periodId: string; klasterId: string; penilaiId: string }) {
  await connectMongoDB();
  const { isSkFinal, isPengelolaFinal, isKeahlianFinal, eligiblePenilai } = await getEligiblePenilaiForKlaster(
    normalizeObjectId(periodId),
    normalizeObjectId(klasterId)
  );

  if (!isSkFinal) {
    const missing = [
      !isPengelolaFinal ? "SK Tim Pengelola RPL" : "",
      !isKeahlianFinal ? "SK Keahlian & Pemetaan Klaster Penilai RPL" : "",
    ].filter(Boolean);
    throw new Error(`Plotting terkunci: ${missing.join(" dan ")} periode aktif wajib difinalisasi terlebih dahulu di SK Generator.`);
  }

  const isEligible = eligiblePenilai.some((p: any) => normalizeObjectId(p._id) === normalizeObjectId(penilaiId));
  if (!isEligible) {
    throw new Error("Penilai tidak memenuhi syarat untuk klaster/periode ini. Pastikan penilai aktif, dipilih pada periode berjalan di SK Pengelola RPL, dan dipetakan ke klaster bidang ilmu tersebut.");
  }
  return { isSkFinal, isPengelolaFinal, isKeahlianFinal };
}

/**
 * Menghitung beban (load) seorang penilai dari jumlah plotting status Aktif.
 */
export async function getPenilaiLoad(penilaiId: string): Promise<number> {
  await connectMongoDB();
  return PenilaiPlotting.countDocuments({ penilaiId, status: "Aktif" });
}
