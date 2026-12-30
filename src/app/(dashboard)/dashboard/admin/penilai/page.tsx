import { AlertNotice, PageHero } from "@/components/dashboard/UIComponents";
import { MenuCard, StatCard } from "@/components/dashboard/SirestiCards";
import { roleMenu } from "@/lib/dashboard-data";
import { connectMongoDB } from "@/lib/mongodb";
import { getAdminQueueCounts } from "@/lib/admin-queue";
import { PenilaiPlotting } from "@/models/PenilaiPlotting";
import { User } from "@/models/User";

export const dynamic = "force-dynamic";

export default async function ManajemenPenilaiHub() {
  await connectMongoDB();

  const [penilaiCount, activePlottingCount, queue] = await Promise.all([
    User.countDocuments({ role: "penilai", status: "aktif" }),
    PenilaiPlotting.countDocuments({ status: "Aktif" }),
    getAdminQueueCounts(),
  ]);

  const penilaiMenu = roleMenu.admin.find((m) => m.label === "Manajemen Penilai")?.children || [];

  return (
    <div style={{ width: "100%", margin: "0 auto" }}>
      <PageHero
        title="Manajemen Penilai"
        subtitle="Kelola database penilai, pemetaan keahlian, dan plotting tugas penilaian mahasiswa."
        tone="primary"
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 w-full" style={{ marginBottom: 28 }}>
        <StatCard
          label="Penilai Aktif"
          value={String(penilaiCount)}
          note="Akun penilai siap bertugas"
          tone="primary"
        />
        <StatCard
          label="Menunggu Plotting"
          value={String(queue.siapPlottingKlaster)}
          note={
            queue.siapPlottingMahasiswa > 0
              ? `${queue.siapPlottingMahasiswa} mahasiswa siap ditugaskan`
              : "Tidak ada antrean F-03"
          }
          tone="warning"
        />
        <StatCard
          label="Plotting Aktif"
          value={String(activePlottingCount)}
          note="Klaster sedang dinilai"
          tone="info"
        />
        <StatCard
          label="Butuh Konfirmasi"
          value={String(queue.butuhKonfirmasi)}
          note="Selesai dinilai penilai"
          tone="success"
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 w-full" style={{ marginBottom: 28 }}>
        {penilaiMenu.map((item, idx) => (
          <MenuCard key={item.label} item={item} disabled={false} index={idx} />
        ))}
      </div>

      <AlertNotice
        tone="info"
        title="Panduan Pengelolaan Penilai"
        message={
          <>
            Akun penilai baru dapat ditambahkan di menu <strong>Data Penilai</strong>. Pastikan setiap penilai
            sudah memiliki mapping keahlian agar muncul pada daftar pilihan saat melakukan <strong>Plotting F03</strong>.
          </>
        }
      />
    </div>
  );
}
