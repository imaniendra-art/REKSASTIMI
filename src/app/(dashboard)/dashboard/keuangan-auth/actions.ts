"use server";

import { redirect } from "next/navigation";
import { connectMongoDB } from "@/lib/mongodb";
import { verifyPassword } from "@/lib/password";
import {
  clearAdminReturnSession,
  getAdminReturnSession,
  getSession,
  setAdminReturnSession,
  setSession,
} from "@/lib/session";
import { User } from "@/models/User";

export type FinanceAuthState = {
  error?: string;
};

export async function unlockFinanceAction(
  _state: FinanceAuthState,
  formData: FormData
): Promise<FinanceAuthState> {
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }

  if (session.role === "keuangan") {
    redirect("/dashboard/keuangan");
  }

  if (session.role !== "admin") {
    return { error: "Akses ditolak." };
  }

  const username = String(formData.get("username") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");

  if (!username || !password) {
    return { error: "Username dan password akun keuangan wajib diisi." };
  }

  await connectMongoDB();

  const financeUser = await User.findOne({
    username,
    role: "keuangan",
    status: "aktif",
  })
    .select("+passwordHash")
    .lean();

  if (!financeUser) {
    return { error: "Akun keuangan tidak ditemukan atau password salah." };
  }

  const passwordValid = await verifyPassword(password, financeUser.passwordHash);
  if (!passwordValid) {
    return { error: "Akun keuangan tidak ditemukan atau password salah." };
  }

  await User.updateOne(
    { _id: financeUser._id },
    { $set: { lastLoginAt: new Date() } }
  );

  await setAdminReturnSession({
    id: session.id,
    name: session.name,
    username: session.username,
    role: "admin",
  });

  await setSession({
    id: financeUser._id.toString(),
    name: financeUser.name,
    username: financeUser.username,
    role: "keuangan",
  });

  redirect("/dashboard/keuangan");
}

export async function returnToAdminAction() {
  const currentSession = await getSession();
  if (!currentSession || currentSession.role !== "keuangan") {
    redirect("/login");
  }

  const adminSession = await getAdminReturnSession();
  if (!adminSession) {
    redirect("/dashboard/keuangan");
  }

  await clearAdminReturnSession();
  await setSession(adminSession);
  redirect("/dashboard/admin");
}
