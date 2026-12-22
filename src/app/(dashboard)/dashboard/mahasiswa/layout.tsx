import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { dashboardByRole } from "@/lib/roles";
import { getSession } from "@/lib/session";

export default async function MahasiswaLayout({ children }: { children: ReactNode }) {
  const session = await getSession();

  if (!session) {
    redirect("/login");
  }

  if (session.role !== "mahasiswa") {
    redirect(dashboardByRole[session.role]);
  }

  return <>{children}</>;
}
