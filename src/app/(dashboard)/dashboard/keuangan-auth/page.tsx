import { redirect } from "next/navigation";
import { dashboardByRole } from "@/lib/roles";
import { getSession } from "@/lib/session";
import { FinanceUnlockForm } from "./FinanceUnlockForm";

export const metadata = {
  title: "Verifikasi Akun Keuangan | REKSA STIMI",
};

export default async function KeuanganAuthPage() {
  const session = await getSession();

  if (!session) {
    redirect("/login");
  }

  if (session.role === "keuangan") {
    redirect("/dashboard/keuangan");
  }

  if (session.role !== "admin") {
    redirect(dashboardByRole[session.role]);
  }

  return (
    <div
      style={{
        width: "100%",
        minHeight: "calc(100vh - 200px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "24px 12px",
      }}
    >
      <div
        className="md-card"
        style={{
          width: "min(480px, 100%)",
          padding: 28,
          borderRadius: 18,
          border: "1px solid var(--md-outline-variant)",
          background: "var(--md-surface-1)",
        }}
      >
        <div
          style={{
            display: "inline-flex",
            padding: "4px 10px",
            borderRadius: 999,
            background: "var(--md-warning-container)",
            color: "var(--md-warning)",
            fontSize: 11.5,
            fontWeight: 800,
            textTransform: "uppercase",
            letterSpacing: "0.04em",
            marginBottom: 12,
          }}
        >
          Otorisasi Khusus Keuangan
        </div>

        <h1
          style={{
            margin: "0 0 8px",
            fontSize: 22,
            fontWeight: 800,
            color: "var(--md-on-surface)",
            lineHeight: 1.25,
          }}
        >
          Masuk dengan Akun Keuangan
        </h1>
        <p
          style={{
            margin: "0 0 22px",
            fontSize: 14,
            lineHeight: 1.55,
            color: "var(--md-on-surface-variant)",
          }}
        >
          Demi pemisahan wewenang dan keamanan transaksi, akses menu Keuangan wajib masuk menggunakan username dan password akun dengan peran <strong>Keuangan</strong> yang terdaftar dan aktif.
        </p>

        <FinanceUnlockForm />
      </div>
    </div>
  );
}
