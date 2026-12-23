import { cache } from "react";
import mongoose from "mongoose";
import { connectMongoDB } from "@/lib/mongodb";
import { REGISTRATION_PAYMENT_REGEX } from "@/lib/payment-types";
import { Payment } from "@/models/Payment";
import { redirect } from "next/navigation";

export function buildPaymentUserFilter(userId: string) {
  return mongoose.Types.ObjectId.isValid(userId)
    ? { $or: [{ userId }, { userId: new mongoose.Types.ObjectId(userId) }] }
    : { userId };
}

export const isRegistrationPaymentAccepted = cache(async (userId: string): Promise<boolean> => {
  await connectMongoDB();
  const acceptedPayment = await Payment.exists({
    ...buildPaymentUserFilter(userId),
    statusVerifikasi: "Diterima",
    jenisPembayaran: REGISTRATION_PAYMENT_REGEX,
  });
  return Boolean(acceptedPayment);
});

export async function ensureRegistrationPayment(userId: string) {
  const isAccepted = await isRegistrationPaymentAccepted(userId);
  if (!isAccepted) {
    redirect("/dashboard/mahasiswa/keuangan?notice=pendaftaran_wajib");
  }
}
