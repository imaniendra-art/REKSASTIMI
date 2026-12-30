"use server";

import mongoose from "mongoose";
import { redirect } from "next/navigation";
import { connectMongoDB } from "@/lib/mongodb";
import {
  clearAdminReturnSession,
  getAdminReturnSession,
  getSession,
  setAdminReturnSession,
  setSession,
} from "@/lib/session";
import { PenilaiPlotting } from "@/models/PenilaiPlotting";
import { User } from "@/models/User";

export async function switchToPenilaiAction(
  plottingId: string
): Promise<{ error: string } | never> {
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }

  if (session.role !== "admin") {
    return { error: "Akses ditolak: hanya Super Admin yang dapat beralih ke akun penilai." };
  }

  if (!mongoose.Types.ObjectId.isValid(plottingId)) {
    return { error: "ID plotting tidak valid." };
  }

  await connectMongoDB();

  const plotting = await PenilaiPlotting.findOne({
    _id: plottingId,
    status: { $ne: "Dibatalkan" },
  })
    .select("penilaiId")
    .lean();

  if (!plotting) {
    return { error: "Data plotting tidak ditemukan atau sudah dibatalkan." };
  }

  const penilaiUser = await User.findOne({
    _id: (plotting as any).penilaiId,
    role: "penilai",
    status: "aktif",
  })
    .select("name username")
    .lean();

  if (!penilaiUser) {
    return { error: "Akun penilai tidak ditemukan atau sedang nonaktif." };
  }

  await setAdminReturnSession({
    id: session.id,
    name: session.name,
    username: session.username,
    role: "admin",
  });

  await setSession({
    id: (penilaiUser as any)._id.toString(),
    name: (penilaiUser as any).name,
    username: (penilaiUser as any).username,
    role: "penilai",
  });

  console.info("[admin-switch-penilai]", {
    adminId: session.id,
    adminName: session.name,
    penilaiId: (penilaiUser as any)._id.toString(),
    penilaiUsername: (penilaiUser as any).username,
    plottingId,
  });

  redirect(`/dashboard/penilai/f03/${plottingId}`);
}

export async function returnToAdminFromPenilaiAction() {
  const currentSession = await getSession();
  if (!currentSession || currentSession.role !== "penilai") {
    redirect("/login");
  }

  const adminSession = await getAdminReturnSession();
  if (!adminSession) {
    redirect("/dashboard/penilai");
  }

  await clearAdminReturnSession();
  await setSession(adminSession);
  redirect("/dashboard/admin/hasil-penilaian-f03");
}
