import Link from "next/link";
import { ensureRegistrationPayment } from "@/lib/payment-guard";
import { getSession } from "@/lib/session";
import { ApplicantProfile } from "@/models/ApplicantProfile";
import { connectMongoDB } from "@/lib/mongodb";
import { redirect } from "next/navigation";
import { PageHero } from "@/components/dashboard/UIComponents";
import CVForm from "./CVForm";

export const metadata = {
  title: "CV & Riwayat Hidup Mahasiswa - REKSA STIMI",
};

export default async function MahasiswaCVPage() {
  const session = await getSession();

  if (!session || session.role !== "mahasiswa") {
    redirect("/login");
  }
  await ensureRegistrationPayment(session.id);

  await connectMongoDB();
  const profile = await ApplicantProfile.findOne({ userId: session.id }).lean();

  const initialData = profile ? JSON.parse(JSON.stringify(profile)) : {};

  return (
    <div style={{ width: "100%", paddingBottom: 40 }}>
      <PageHero
        title="CV & Riwayat Hidup (F-07)"
        subtitle="Catat riwayat pendidikan, pekerjaan, pelatihan, penghargaan, dan organisasi sebagai dasar evaluasi RPL."
        tone="primary"
        rightContent={
          <Link href="/dashboard/mahasiswa" className="reksa-btn reksa-btn-secondary">
            Kembali ke Dashboard
          </Link>
        }
      />
      <CVForm initialData={initialData} />
    </div>
  );
}
