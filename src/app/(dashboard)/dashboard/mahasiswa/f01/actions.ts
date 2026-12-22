"use server";

import { revalidatePath } from "next/cache";
import { getSession } from "@/lib/session";
import { connectMongoDB } from "@/lib/mongodb";
import { getOrCreateApplicantProfile } from "@/lib/applicant-profile";
import { ApplicantProfile } from "@/models/ApplicantProfile";

export async function approveF01Action(agreed: boolean) {
  const session = await getSession();
  if (!session || session.role !== "mahasiswa") {
    return { success: false, error: "Sesi mahasiswa tidak valid." };
  }

  if (!agreed) {
    return { success: false, error: "Silakan centang persetujuan terlebih dahulu." };
  }

  await connectMongoDB();
  await getOrCreateApplicantProfile(session);

  const now = new Date();
  await ApplicantProfile.findOneAndUpdate(
    { userId: session.id },
    {
      $set: {
        "progress.f01Approved": true,
        "progress.f01ApprovedAt": now,
      },
    },
    { new: true }
  );

  revalidatePath("/dashboard/mahasiswa/f01");
  revalidatePath("/dashboard/mahasiswa/download");
  revalidatePath("/dashboard/mahasiswa");

  return { success: true, approvedAt: now.toISOString() };
}
