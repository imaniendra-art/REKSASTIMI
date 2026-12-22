export const REGISTRATION_FEE_LABEL = "Biaya Pendaftaran RPL";
export const INITIAL_PAYMENT_LABEL = "Pembayaran Awal";

export const REGISTRATION_PAYMENT_TYPES = [
  REGISTRATION_FEE_LABEL,
  INITIAL_PAYMENT_LABEL,
] as const;

export const REGISTRATION_PAYMENT_REGEX = /^(Biaya Pendaftaran RPL|Pembayaran Awal)$/i;

export function isRegistrationPaymentType(jenisPembayaran: string): boolean {
  const normalized = jenisPembayaran.trim();
  return REGISTRATION_PAYMENT_REGEX.test(normalized);
}
