import { MenuCard, StatCard } from "@/components/dashboard/SirestiCards";
import { PageHero } from "@/components/dashboard/UIComponents";
import { roleMenu } from "@/lib/dashboard-data";
import { connectMongoDB } from "@/lib/mongodb";
import { MataKuliah } from "@/models/MataKuliah";
import { Klaster } from "@/models/Klaster";

export default async function AkademikDashboardPage() {
  await connectMongoDB();

  const [countMaster, countRpl, countKlaster] = await Promise.all([
    MataKuliah.countDocuments(),
    MataKuliah.countDocuments({ isRpl: true }),
    Klaster.countDocuments(),
  ]);

  const akademikCards = roleMenu.akademik
    .slice(1)
    .filter((item) => !item.href.startsWith("/dashboard/akademik/lms"));

  return (
    <div style={{ width: "100%", margin: "0 auto" }}>
      {/* ── Hero Banner ── */}
      <PageHero
        title="Data Akademik RPL"
        subtitle="Manajemen Kurikulum & Klaster Ilmu · STIMI YAPMI Makassar"
      />

      {/* ── Stat Cards ── */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 w-full" style={{ marginBottom: 32 }}>
        <StatCard label="Master Matkul" value={String(countMaster)}  note="Total Kurikulum"     tone="primary" index={0} />
        <StatCard label="Aktif RPL"     value={String(countRpl)}     note="Dibuka Jalur RPL"    tone="success" index={1} />
        <StatCard label="Klaster Ilmu"  value={String(countKlaster)} note="Rumpun Terdaftar"    tone="info"    index={2} />
        <StatCard label="Status"        value="Online"               note="Sistem Terintegrasi" tone="dark"    index={3} />
      </div>

      {/* ── Menu Cards ── */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 w-full" style={{ marginBottom: 32 }}>
        {akademikCards.map((item, i) => (
          <MenuCard item={item} key={item.label} disabled={false} index={i} />
        ))}
      </div>
    </div>
  );
}

