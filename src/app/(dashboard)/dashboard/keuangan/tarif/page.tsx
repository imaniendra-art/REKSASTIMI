import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { getFinanceSettings } from "@/lib/finance-settings";
import { TarifClient } from "./TarifClient";

export default async function TarifKeuanganPage() {
  const session = await getSession();
  if (!session) redirect("/login");
  if (session.role === "admin") redirect("/dashboard/keuangan-auth");
  if (session.role !== "keuangan") redirect("/dashboard");

  const settings = await getFinanceSettings();

  return (
    <div style={{ width: "100%", margin: "0 auto" }}>
      <TarifClient initialSettings={settings} />
    </div>
  );
}
