import Link from "next/link";
import { ensureRegistrationPayment } from "@/lib/payment-guard";
import { getSession } from "@/lib/session";
import { getOrCreateApplicantProfile } from "@/lib/applicant-profile";
import { redirect } from "next/navigation";
import { PageHero } from "@/components/dashboard/UIComponents";
import BiodataForm from "./BiodataForm";

export const metadata = {
  title: "Biodata Diri Mahasiswa - REKSA STIMI",
};

export default async function BiodataPage() {
  const session = await getSession();

  if (!session || session.role !== "mahasiswa") {
    redirect("/login");
  }
  await ensureRegistrationPayment(session.id);

  const { profile } = await getOrCreateApplicantProfile(session);

  const initialData = profile ? JSON.parse(JSON.stringify(profile)) : {};

  return (
    <div style={{ width: "100%", paddingBottom: 40 }}>
      <PageHero
        title="Biodata Diri Mahasiswa (F-01)"
        subtitle="Lengkapi identitas resmi sesuai KTP/KK dan standar Neo Feeder PDDIKTI beserta dokumen pendukung."
        tone="primary"
        rightContent={
          <Link href="/dashboard/mahasiswa" className="reksa-btn reksa-btn-secondary">
            Kembali ke Dashboard
          </Link>
        }
      />
      <BiodataForm initialData={initialData} />
    </div>
  );
}
