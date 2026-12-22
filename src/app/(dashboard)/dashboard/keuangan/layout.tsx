import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { dashboardByRole } from "@/lib/roles";
import { getAdminReturnSession, getSession } from "@/lib/session";
import { returnToAdminAction } from "../keuangan-auth/actions";

export default async function KeuanganLayout({ children }: { children: ReactNode }) {
  const session = await getSession();

  if (!session) {
    redirect("/login");
  }

  if (session.role === "admin") {
    redirect("/dashboard/keuangan-auth");
  }

  if (session.role !== "keuangan") {
    redirect(dashboardByRole[session.role]);
  }

  const adminReturn = await getAdminReturnSession();

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      {adminReturn && (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: 12,
            padding: "12px 18px",
            borderRadius: 12,
            background: "var(--md-surface-1)",
            border: "1px solid var(--md-primary)",
            boxShadow: "var(--md-shadow-1)",
          }}
        >
          <div style={{ fontSize: 13.5, color: "var(--md-on-surface)" }}>
            Aktif sebagai akun Keuangan: <strong>{session.name}</strong> ({session.username})
          </div>
          <form action={returnToAdminAction}>
            <button
              type="submit"
              className="reksa-btn reksa-btn-primary"
              style={{ minHeight: 36, padding: "0 16px", fontSize: 13 }}
            >
              ← Kembali ke Super Admin
            </button>
          </form>
        </div>
      )}
      {children}
    </div>
  );
}
