import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { getFinanceDashboardData } from "./data";
import { KeuanganDashboardClient } from "./KeuanganDashboardClient";

export default async function KeuanganDashboardPage() {
  const session = await getSession();
  if (!session) redirect("/login");
  if (session.role === "admin") redirect("/dashboard/keuangan-auth");
  if (session.role !== "keuangan") redirect("/dashboard");

  const { payments, analytics } = await getFinanceDashboardData();

  return (
    <div style={{ width: "100%", margin: "0 auto" }}>
      <KeuanganDashboardClient payments={payments} analytics={analytics} />
    </div>
  );
}
