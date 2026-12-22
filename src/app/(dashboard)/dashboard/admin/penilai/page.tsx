import { AlertNotice, PageHero } from "@/components/dashboard/UIComponents";
import { MenuCard, StatCard } from "@/components/dashboard/SirestiCards";
import { roleMenu } from "@/lib/dashboard-data";
import { connectMongoDB } from "@/lib/mongodb";
import { User } from "@/models/User";

export const dynamic = "force-dynamic";

export default async function ManajemenPenilaiHub() {
  await connectMongoDB();
  
  // Hitung jumlah penilai aktif
  const penilaiCount = await User.countDocuments({ role: "penilai", status: "aktif" });
  
  // Dapatkan menu khusus Manajemen Penilai
  const penilaiMenu = roleMenu.admin.find(m => m.label === "Manajemen Penilai")?.children || [];

  return (
    <div style={{ width: "100%", margin: "0 auto" }}>
      <PageHero
        title="Manajemen Penilai"
        subtitle="Kelola database penilai, pemetaan keahlian, dan plotting tugas penilaian mahasiswa."
        tone="primary"
      />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 w-full" style={{ marginBottom: 32 }}>
        <StatCard
          label="Database Penilai"
          value={`${penilaiCount}`}
          note="Penilai dengan status aktif di sistem"
          tone="danger"
          isTextValue={false}
        />
        <StatCard
          label="Plotting Aktif"
          value="Otomatis"
          note="Sistem membaca berdasarkan mapping F03"
          tone="warning"
          isTextValue={true}
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 w-full" style={{ marginBottom: 32 }}>
        {penilaiMenu.map((item, idx) => (
          <MenuCard key={item.label} item={item} disabled={false} index={idx} />
        ))}
      </div>
      
      <AlertNotice
        tone="info"
        title="Panduan Pengelolaan Penilai"
        message={
          <>
            Akun penilai baru dapat langsung ditambahkan di menu <strong>Data Penilai</strong>. Pastikan setiap penilai
            sudah memiliki mapping keahlian agar muncul pada daftar pilihan saat melakukan <strong>Plotting F03</strong>.
          </>
        }
      />
    </div>
  );
}
