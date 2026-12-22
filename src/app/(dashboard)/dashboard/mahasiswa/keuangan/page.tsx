import Link from "next/link";
import { connectMongoDB } from "@/lib/mongodb";
import { getSession } from "@/lib/session";
import { Payment } from "@/models/Payment";
import { getFinanceSettings } from "@/lib/finance-settings";
import { REGISTRATION_PAYMENT_REGEX } from "@/lib/payment-types";
import { PageHero } from "@/components/dashboard/UIComponents";
import { StatCard } from "@/components/dashboard/SirestiCards";
import KeuanganClient from "./KeuanganClient";

export const metadata = {
  title: "Keuangan Mahasiswa - REKSA STIMI",
};

export default async function MahasiswaKeuanganPage() {
  await connectMongoDB();
  const [session, settings] = await Promise.all([
    getSession(),
    getFinanceSettings(),
  ]);

  if (!session?.id || session.role !== "mahasiswa") {
    return <div>Unauthorized</div>;
  }

  const historiDoc = await Payment.find({ userId: session.id }).sort({ tanggalBayar: -1 }).lean();
  const histori = historiDoc.map((doc) => ({
    ...doc,
    _id: doc._id.toString(),
    userId: doc.userId.toString(),
    tanggalBayar: doc.tanggalBayar.toISOString(),
    keterangan: doc.keterangan || "",
    catatanAdmin: doc.catatanAdmin || "",
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  }));

  const acceptedRegistrationPayment = await Payment.exists({
    userId: session.id,
    statusVerifikasi: "Diterima",
    jenisPembayaran: REGISTRATION_PAYMENT_REGEX,
  });

  const pendingRegistrationPaymentDoc = await Payment.findOne({
    userId: session.id,
    statusVerifikasi: "Proses",
    jenisPembayaran: REGISTRATION_PAYMENT_REGEX,
  }).sort({ createdAt: -1 }).lean();

  const rejectedRegistrationPaymentDoc = await Payment.findOne({
    userId: session.id,
    statusVerifikasi: "Ditolak",
    jenisPembayaran: REGISTRATION_PAYMENT_REGEX,
  }).sort({ createdAt: -1 }).lean();

  const totalDana = histori.reduce((acc, curr) => {
    return curr.statusVerifikasi === "Diterima" ? acc + curr.nominal : acc;
  }, 0);

  const prosesCount = histori.filter((item) => item.statusVerifikasi === "Proses").length;
  const diterimaCount = histori.filter((item) => item.statusVerifikasi === "Diterima").length;
  const ditolakCount = histori.filter((item) => item.statusVerifikasi === "Ditolak").length;
  const isRegistrationAccepted = Boolean(acceptedRegistrationPayment);

  const pendingRegistrationPayment = pendingRegistrationPaymentDoc
    ? {
        tanggalBayar: pendingRegistrationPaymentDoc.tanggalBayar.toISOString(),
        nominal: pendingRegistrationPaymentDoc.nominal,
        createdAt: pendingRegistrationPaymentDoc.createdAt.toISOString(),
      }
    : null;

  const rejectedRegistrationPayment = rejectedRegistrationPaymentDoc
    ? {
        catatanAdmin: rejectedRegistrationPaymentDoc.catatanAdmin || "",
        tanggalBayar: rejectedRegistrationPaymentDoc.tanggalBayar.toISOString(),
      }
    : null;

  const statusRegistrasiValue = isRegistrationAccepted
    ? "Terverifikasi"
    : prosesCount > 0
      ? "Diproses"
      : "Belum Lunas";

  const statusRegistrasiBadge = isRegistrationAccepted
    ? "Akses akademik aktif"
    : prosesCount > 0
      ? "Menunggu validasi keuangan"
      : "Wajib registrasi awal";

  return (
    <div style={{ width: "100%", paddingBottom: 40, display: "flex", flexDirection: "column", gap: 16 }}>
      <PageHero
        title="Administrasi Keuangan RPL"
        subtitle="Kelola pembayaran pendaftaran atau pembayaran awal, unggah 4 berkas legalitas, dan pantau status verifikasi."
        tone={isRegistrationAccepted ? "success" : prosesCount > 0 ? "warning" : "primary"}
        badgeText={isRegistrationAccepted ? "Terverifikasi" : prosesCount > 0 ? "Diproses" : "Wajib Bayar"}
        rightContent={
          <Link href="/dashboard/mahasiswa" className="reksa-btn reksa-btn-secondary">
            Kembali ke Dashboard
          </Link>
        }
      />

      {/* 4 Kartu Status & Metrik Keuangan (Standar StatCard Admin) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 w-full">
        <StatCard
          label="Status Pendaftaran"
          value={statusRegistrasiValue}
          note={statusRegistrasiBadge}
          tone={isRegistrationAccepted ? "success" : prosesCount > 0 ? "warning" : "primary"}
          isTextValue
        />
        <StatCard
          label="Menunggu Validasi"
          value={String(prosesCount)}
          note={prosesCount > 0 ? "Transaksi dalam antrean" : "Antrean bersih"}
          tone="warning"
        />
        <StatCard
          label="Pembayaran Diterima"
          value={String(diterimaCount)}
          note={totalDana > 0 ? `Total: Rp ${totalDana.toLocaleString("id-ID")}` : "Belum ada pembayaran"}
          tone="success"
        />
        <StatCard
          label="Pembayaran Ditolak"
          value={String(ditolakCount)}
          note={ditolakCount > 0 ? "Perlu unggah ulang bukti" : "Tidak ada penolakan"}
          tone="danger"
        />
      </div>

      {/* Client Component dengan Form & Transaksi */}
      <KeuanganClient
        histori={histori}
        isRegistrationAccepted={isRegistrationAccepted}
        pendingRegistrationPayment={pendingRegistrationPayment}
        rejectedRegistrationPayment={rejectedRegistrationPayment}
        settings={settings}
      />
    </div>
  );
}
