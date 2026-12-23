import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { getSession } from "@/lib/session";
import { isRegistrationPaymentAccepted } from "@/lib/payment-guard";

export default async function DashboardLayout({ children }: { children: ReactNode }) {
  const session = await getSession();

  if (!session) {
    redirect("/login");
  }

  const isPaymentLocked =
    session.role === "mahasiswa"
      ? !(await isRegistrationPaymentAccepted(session.id))
      : false;

  return (
    <DashboardShell
      user={{
        name: session.name,
        role: session.role,
        isPaymentLocked,
      }}
    >
      {children}
    </DashboardShell>
  );
}
