import { redirect } from "next/navigation";
import mongoose from "mongoose";
import { getSession } from "@/lib/session";
import { connectMongoDB } from "@/lib/mongodb";
import { User } from "@/models/User";
import { PenilaiProfile } from "@/models/PenilaiProfile";
import { PenilaiPlotting } from "@/models/PenilaiPlotting";
import { Period } from "@/models/Period";
import { PenilaiBiodataPrint } from "@/components/document/PenilaiBiodataPrint";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ penilaiId: string }> }) {
  const { penilaiId } = await params;
  if (!mongoose.Types.ObjectId.isValid(penilaiId)) return { title: "F04 Biodata Penilai" };
  await connectMongoDB();
  const u = await User.findById(penilaiId).select("name").lean();
  return { title: `F04 - ${(u as any)?.name || "Penilai Akademisi"}` };
}

export default async function CetakF04Page({ params }: { params: Promise<{ penilaiId: string }> }) {
  const session = await getSession();
  if (!session) redirect("/login");

  const { penilaiId } = await params;
  if (!mongoose.Types.ObjectId.isValid(penilaiId)) {
    return <div style={{ padding: 40, textAlign: "center" }}>ID Penilai tidak valid.</div>;
  }

  await connectMongoDB();

  let allowed = session.role === "admin" || (session.role === "penilai" && session.id === penilaiId);
  if (!allowed && session.role === "mahasiswa") {
    const plot = await PenilaiPlotting.findOne({
      mahasiswaId: session.id,
      penilaiId,
      status: { $ne: "Dibatalkan" },
    })
      .select("_id")
      .lean();
    allowed = Boolean(plot);
  }

  if (!allowed) {
    return <div style={{ padding: 40, textAlign: "center" }}>Akses ditolak.</div>;
  }

  const [penilaiUser, penilaiProfile, activePeriod] = await Promise.all([
    User.findById(penilaiId).select("name email").lean(),
    PenilaiProfile.findOne({ userId: penilaiId }).lean(),
    Period.findOne({ isActive: true }).select("namaPeriode").lean(),
  ]);

  if (!penilaiUser) {
    return <div style={{ padding: 40, textAlign: "center" }}>Data penilai tidak ditemukan.</div>;
  }

  return (
    <PenilaiBiodataPrint
      formCode="F-04"
      user={JSON.parse(JSON.stringify(penilaiUser))}
      profile={penilaiProfile ? JSON.parse(JSON.stringify(penilaiProfile)) : {}}
      periode={(activePeriod as any)?.namaPeriode || "2026"}
    />
  );
}
