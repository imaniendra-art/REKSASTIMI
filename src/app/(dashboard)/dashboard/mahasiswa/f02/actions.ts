"use server";

import { connectMongoDB } from "@/lib/mongodb";
import { F02Pengajuan } from "@/models/F02Pengajuan";
import { ApplicantProfile } from "@/models/ApplicantProfile";
import { Payment } from "@/models/Payment";
import { getSession } from "@/lib/session";
import { REGISTRATION_PAYMENT_REGEX } from "@/lib/payment-types";
import { revalidatePath } from "next/cache";
import mongoose from "mongoose";

export async function saveF02(data: { matkulId: string; jenisPengajuan: string }[], concentration?: string) {
  const session = await getSession();
  if (!session || session.role !== "mahasiswa") {
    throw new Error("Unauthorized");
  }

  await connectMongoDB();

  try {
    const isObjectId = mongoose.Types.ObjectId.isValid(session.id);
    const acceptedPayment = await Payment.exists({
      $or: [
        { userId: session.id },
        ...(isObjectId ? [{ userId: new mongoose.Types.ObjectId(session.id) }] : [])
      ],
      statusVerifikasi: "Diterima",
      jenisPembayaran: REGISTRATION_PAYMENT_REGEX,
    });
    if (!acceptedPayment) {
      return { success: false, message: "Selesaikan verifikasi pembayaran pendaftaran terlebih dahulu." };
    }

    const validEntries = Array.isArray(data)
      ? data.filter(
          (item) =>
            item &&
            typeof item.matkulId === "string" &&
            mongoose.Types.ObjectId.isValid(item.matkulId) &&
            typeof item.jenisPengajuan === "string" &&
            item.jenisPengajuan.trim().length > 0
        )
      : [];

    // Clear existing F02 choices for this user
    await F02Pengajuan.deleteMany({ userId: session.id });

    // Insert new choices
    if (validEntries.length > 0) {
      const docsToInsert = validEntries.map((item) => ({
        userId: session.id,
        matkulId: item.matkulId,
        jenisPengajuan: item.jenisPengajuan.trim(),
      }));
      await F02Pengajuan.insertMany(docsToInsert);
    }

    // Check existing profile to not downgrade status
    const profile = await ApplicantProfile.findOne({ userId: session.id }).lean();
    
    const updateSet: Record<string, unknown> = { concentration: concentration?.trim() || "-" };
    
    if (profile && validEntries.length > 0) {
      const currentStatus = profile.statusRpl || "PENDAFTARAN";
      if (["PENDAFTARAN", "LENGKAPI_CV", "PEMBAYARAN", "ASESMEN_F02", "ASESMEN_KOMPETENSI"].includes(currentStatus)) {
        updateSet.statusRpl = "EVALUASI_F03";
        updateSet["progress.f02Status"] = "SELESAI";
      }
    }

    await ApplicantProfile.updateOne(
      { userId: session.id },
      { $set: updateSet },
      { upsert: false }
    );

    revalidatePath("/dashboard/mahasiswa/f02");
    revalidatePath("/dashboard/mahasiswa");
    return { success: true, message: "Berhasil menyimpan pengajuan F02!" };
  } catch (error: any) {
    console.error("F02 Save Error:", error);
    return { success: false, message: error.message || "Gagal menyimpan pengajuan F02." };
  }
}
