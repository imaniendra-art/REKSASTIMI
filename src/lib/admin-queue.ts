import { connectMongoDB } from "@/lib/mongodb";
import { ApplicantProfile } from "@/models/ApplicantProfile";
import { F03Evaluasi } from "@/models/F03Evaluasi";
import { HasilPenilaianKonfirmasi } from "@/models/HasilPenilaianKonfirmasi";
import { Payment } from "@/models/Payment";
import { PenilaiPlotting } from "@/models/PenilaiPlotting";
import { RplSanggahan } from "@/models/RplSanggahan";
import { User } from "@/models/User";

export type AdminNotificationItem = {
  key: string;
  label: string;
  detail: string;
  count: number;
  href: string;
};

export type AdminQueueSummary = {
  pembayaranMenunggu: number;
  siapPlottingKlaster: number;
  siapPlottingMahasiswa: number;
  butuhKonfirmasi: number;
  sanggahanAktif: number;
  siapPleno: number;
  total: number;
  recentUnplottedNames: string[];
  items: AdminNotificationItem[];
};

export async function getAdminQueueCounts(): Promise<AdminQueueSummary> {
  await connectMongoDB();

  const [
    pembayaranMenunggu,
    submittedPairs,
    plottings,
    confirmedDocs,
    sanggahanAktif,
    siapPleno,
  ] = await Promise.all([
    Payment.countDocuments({ statusVerifikasi: "Proses" }),
    F03Evaluasi.aggregate([
      { $match: { isSubmitted: true } },
      { $group: { _id: { userId: "$userId", klasterId: "$klasterId" } } },
    ]),
    PenilaiPlotting.find({ status: { $in: ["Aktif", "Selesai"] } })
      .select("mahasiswaId klasterId status")
      .lean(),
    HasilPenilaianKonfirmasi.find({ status: "Dikonfirmasi" })
      .select("plottingId")
      .lean(),
    RplSanggahan.countDocuments({ status: { $in: ["SUBMITTED", "DITINDAKLANJUTI"] } }),
    ApplicantProfile.countDocuments({ statusRpl: { $in: ["KONFIRMASI_HASIL", "SIAP_PLENO"] } }),
  ]);

  const plottedPairSet = new Set<string>();
  for (const p of plottings as any[]) {
    if (p.mahasiswaId && p.klasterId) {
      plottedPairSet.add(`${p.mahasiswaId.toString()}:${p.klasterId.toString()}`);
    }
  }

  const unplottedStudentIdSet = new Set<string>();
  let siapPlottingKlaster = 0;

  for (const row of submittedPairs as any[]) {
    const mId = row._id?.userId?.toString();
    const kId = row._id?.klasterId?.toString();
    if (!mId || !kId) continue;
    if (!plottedPairSet.has(`${mId}:${kId}`)) {
      siapPlottingKlaster++;
      unplottedStudentIdSet.add(mId);
    }
  }

  const confirmedPlottingIds = new Set(
    (confirmedDocs as any[]).map((c) => c.plottingId?.toString()).filter(Boolean)
  );
  const butuhKonfirmasi = (plottings as any[]).filter(
    (p) => p.status === "Selesai" && !confirmedPlottingIds.has(p._id?.toString())
  ).length;

  let recentUnplottedNames: string[] = [];
  if (unplottedStudentIdSet.size > 0) {
    const sampleIds = [...unplottedStudentIdSet].slice(0, 3);
    const students = await User.find({ _id: { $in: sampleIds } }).select("name").lean();
    recentUnplottedNames = (students as any[]).map((s) => s.name).filter(Boolean);
  }

  const siapPlottingMahasiswa = unplottedStudentIdSet.size;
  const items: AdminNotificationItem[] = [];

  if (siapPlottingKlaster > 0) {
    const nameHint = recentUnplottedNames.length > 0 ? ` (${recentUnplottedNames.join(", ")})` : "";
    items.push({
      key: "plotting",
      label: "F-03 Siap Plotting Penilai",
      detail: `${siapPlottingMahasiswa} mahasiswa · ${siapPlottingKlaster} klaster menunggu${nameHint}`,
      count: siapPlottingKlaster,
      href: "/dashboard/admin/plotting-f03",
    });
  }
  if (pembayaranMenunggu > 0) {
    items.push({
      key: "keuangan",
      label: "Validasi Pembayaran",
      detail: `${pembayaranMenunggu} bukti transfer menunggu verifikasi`,
      count: pembayaranMenunggu,
      href: "/dashboard/keuangan",
    });
  }
  if (butuhKonfirmasi > 0) {
    items.push({
      key: "konfirmasi",
      label: "Hasil Penilaian Butuh Konfirmasi",
      detail: `${butuhKonfirmasi} klaster selesai dinilai`,
      count: butuhKonfirmasi,
      href: "/dashboard/admin/hasil-penilaian-f03",
    });
  }
  if (sanggahanAktif > 0) {
    items.push({
      key: "sanggahan",
      label: "Sanggahan Hasil RPL",
      detail: `${sanggahanAktif} sanggahan mahasiswa menunggu tindak lanjut`,
      count: sanggahanAktif,
      href: "/dashboard/admin/finalisasi-rpl",
    });
  }
  if (siapPleno > 0) {
    items.push({
      key: "pleno",
      label: "Konfirmasi & Finalisasi RPL",
      detail: `${siapPleno} mahasiswa siap dibuatkan draf / finalisasi`,
      count: siapPleno,
      href: "/dashboard/admin/finalisasi-rpl",
    });
  }

  const total = pembayaranMenunggu + siapPlottingKlaster + butuhKonfirmasi + sanggahanAktif + siapPleno;

  return {
    pembayaranMenunggu,
    siapPlottingKlaster,
    siapPlottingMahasiswa,
    butuhKonfirmasi,
    sanggahanAktif,
    siapPleno,
    total,
    recentUnplottedNames,
    items,
  };
}
