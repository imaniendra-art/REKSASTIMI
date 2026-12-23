import { ensureRegistrationPayment } from "@/lib/payment-guard";
import { getSession } from "@/lib/session";
import { connectMongoDB } from "@/lib/mongodb";
import { MataKuliah } from "@/models/MataKuliah";
import { ApplicantProfile } from "@/models/ApplicantProfile";
import { F02Pengajuan } from "@/models/F02Pengajuan";
import { redirect } from "next/navigation";
import Link from "next/link";
import { PageHero } from "@/components/dashboard/UIComponents";
import FormF02Client from "./FormF02Client";

export const metadata = {
  title: "F02 Formulir Aplikasi RPL - REKSA STIMI",
};

export default async function F02Page() {
  const session = await getSession();

  if (!session || session.role !== "mahasiswa") {
    redirect("/login");
  }
  await ensureRegistrationPayment(session.id);

  await connectMongoDB();

  // 1. Fetch Profile & existing F02 choices
  const [profileDoc, existingF02] = await Promise.all([
    ApplicantProfile.findOne({ userId: session.id }).lean(),
    F02Pengajuan.find({ userId: session.id }).lean(),
  ]);

  if (!profileDoc?.progress?.f01Approved && existingF02.length === 0) {
    redirect("/dashboard/mahasiswa/f01");
  }
  const rawDob = profileDoc?.identity?.dateOfBirth;
  const dobString = rawDob instanceof Date ? rawDob.toISOString().split("T")[0] : String(rawDob || "-");

  const profile = profileDoc
    ? {
        name: (profileDoc.identity?.fullName || session.name || "MAHASISWA RPL").toUpperCase(),
        nik: profileDoc.identity?.nik || "-",
        pob: (profileDoc.identity?.placeOfBirth || "-").toUpperCase(),
        dob: dobString,
        gender: profileDoc.identity?.gender === "L" ? "LAKI-LAKI" : profileDoc.identity?.gender === "P" ? "PEREMPUAN" : profileDoc.identity?.gender || "-",
      }
    : {
        name: (session.name || "MAHASISWA RPL").toUpperCase(),
        nik: "-",
        pob: "-",
        dob: "-",
        gender: "-",
      };

  // 2. Fetch all Mata Kuliah
  const mkDocs = await MataKuliah.find().sort({ semester: 1, kode: 1 }).lean();
  const concentrationOptions = Array.from(
    new Set(
      mkDocs
        .map((mk) => String(mk.konsentrasi || "").trim())
        .filter(Boolean)
    )
  ).sort((a, b) => a.localeCompare(b));

  // Group by semester
  const matkulPerSemester: Record<number, any[]> = {};
  mkDocs.forEach((mk) => {
    const sem = mk.semester || 1;
    if (!matkulPerSemester[sem]) {
      matkulPerSemester[sem] = [];
    }
    const resolvedNama = String(mk.namaMatkul || (mk as any).nama || mk.kode || "Mata Kuliah").trim();
    matkulPerSemester[sem].push({
      id: mk._id.toString(),
      kode: mk.kode || "-",
      namaMatkul: resolvedNama,
      sks: Number(mk.sks) || 0,
      semester: sem,
      isRpl: mk.isRpl !== false,
    });
  });

  // 3. Map existing F02 choices
  const pilihanUser: Record<string, string> = {};
  existingF02.forEach((f) => {
    pilihanUser[f.matkulId.toString()] = f.jenisPengajuan;
  });

  return (
    <div style={{ width: "100%", paddingBottom: 40 }}>
      <PageHero
        title="Formulir Aplikasi RPL (F-02)"
        subtitle="Pilih mata kuliah yang akan diajukan konversi melalui jalur Transfer atau Perolehan SKS (maksimal 100 SKS)."
        tone="primary"
        rightContent={
          <Link href="/dashboard/mahasiswa" className="reksa-btn reksa-btn-secondary">
            Kembali ke Dashboard
          </Link>
        }
      />
      <FormF02Client
        profile={profile}
        matkulPerSemester={matkulPerSemester}
        pilihanUser={pilihanUser}
        initialConcentration={profileDoc?.concentration || "-"}
        concentrationOptions={concentrationOptions}
      />
    </div>
  );
}
