import { AlertNotice, PageHero } from "@/components/dashboard/UIComponents";
import { connectMongoDB } from "@/lib/mongodb";
import { roleLabels } from "@/lib/roles";
import { User } from "@/models/User";
import type { Role } from "@/types/roles";
import Link from "next/link";
import { createManagerUser, deleteManagerUser, resetManagerPassword } from "./actions";

type PageProps = {
  searchParams?: Promise<{ q?: string | string[]; status?: string | string[]; message?: string | string[]; create?: string | string[] }>;
};

const managerRoles: Role[] = ["admin", "keuangan", "akademik", "penilai"];

function getParam(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] ?? "" : value ?? "";
}

function escapeRegex(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function formatDate(value: unknown) {
  if (!value) return "-";
  const date = new Date(String(value));
  if (Number.isNaN(date.getTime())) return "-";
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function roleBadge(role: Role) {
  const styles: Record<Role, { bg: string; text: string }> = {
    admin: { bg: "var(--md-surface-2)", text: "var(--md-on-surface)" },
    keuangan: { bg: "var(--md-success-container)", text: "var(--md-success)" },
    akademik: { bg: "var(--md-primary-container)", text: "var(--md-on-primary-container)" },
    penilai: { bg: "var(--md-error-container)", text: "var(--md-error)" },
    mahasiswa: { bg: "var(--md-info-container)", text: "var(--md-info)" },
  };

  return (
    <span
      style={{
        display: "inline-flex",
        borderRadius: 6,
        padding: "3px 8px",
        background: styles[role].bg,
        color: styles[role].text,
        fontSize: 11,
        fontWeight: 700,
        textTransform: "uppercase",
      }}
    >
      {role === "admin" ? "Super Admin" : roleLabels[role]}
    </span>
  );
}

export default async function ManagerAccountsPage({ searchParams }: PageProps) {
  await connectMongoDB();
  const params = searchParams ? await searchParams : {};
  const q = getParam(params.q).trim();
  const status = getParam(params.status);
  const message = getParam(params.message);
  const showCreate = getParam(params.create) === "1";
  const regex = q ? new RegExp(escapeRegex(q), "i") : null;

  const query = {
    role: { $in: managerRoles },
    ...(regex
      ? {
          $or: [{ name: regex }, { username: regex }, { email: regex }],
        }
      : {}),
  };

  const users = await User.find(query).sort({ role: 1, name: 1 }).lean();
  const totals = managerRoles.map((role) => ({
    role,
    total: users.filter((user: any) => user.role === role).length,
  }));

  return (
    <div style={{ width: "100%", margin: "0 auto" }}>
      <PageHero
        title="Daftar Akun Pengelola"
        subtitle="Daftar akun super admin, keuangan, akademik, dan penilai yang memiliki akses ke area pengelolaan REKSA STIMI."
        tone="dark"
        rightContent={
          <Link className="reksa-btn reksa-btn-primary" href="/dashboard/admin/users/pengelola?create=1#form-pengguna">
            Pengguna Baru
          </Link>
        }
      />

      {message && <AlertNotice tone={status === "success" ? "success" : "error"} message={message} />}

      {showCreate && (
        <div
          id="form-pengguna"
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 9999,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 16,
            background: "rgba(4, 15, 34, 0.56)",
            backdropFilter: "blur(4px)",
          }}
        >
          <div
            style={{
              width: "100%",
              maxWidth: 560,
              overflow: "hidden",
              background: "var(--md-surface-1)",
              border: "1px solid var(--md-outline-variant)",
              borderRadius: 16,
              boxShadow: "var(--md-shadow-3)",
            }}
          >
            <div
              style={{
                padding: "18px 22px",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                borderBottom: "1px solid var(--md-outline-variant)",
                gap: 12,
              }}
            >
              <div>
                <h2 style={{ fontSize: 16, fontWeight: 700, color: "var(--md-on-surface)", margin: 0 }}>
                  Pengguna Baru
                </h2>
                <p style={{ marginTop: 2, fontSize: 12.5, color: "var(--md-on-surface-variant)", marginBottom: 0 }}>
                  Tambahkan akun pengelola sesuai role.
                </p>
              </div>
              <Link href="/dashboard/admin/users/pengelola" className="reksa-btn reksa-btn-secondary" style={{ minHeight: 34, fontSize: 12 }}>
                Tutup
              </Link>
            </div>
            <form action={createManagerUser} style={{ padding: 22 }}>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <input name="name" placeholder="Nama lengkap" required className="reksa-input" />
                <input name="username" placeholder="Username / email login" required className="reksa-input" />
                <input name="email" type="email" placeholder="Email aktif" className="reksa-input" />
                <input name="password" type="password" placeholder="Password awal" required minLength={6} className="reksa-input" />
                <select name="role" required defaultValue="" className="reksa-input">
                  <option value="" disabled>Pilih role</option>
                  <option value="admin">Super Admin</option>
                  <option value="keuangan">Keuangan</option>
                  <option value="akademik">Akademik</option>
                  <option value="penilai">Penilai</option>
                </select>
              </div>
              <div style={{ paddingTop: 18, display: "flex", justifyContent: "flex-end", gap: 10 }}>
                <button type="submit" className="reksa-btn reksa-btn-primary">
                  Simpan Pengguna
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <div className="md-card" style={{ padding: 16, marginBottom: 18, borderRadius: 14 }}>
        <form className="flex flex-col md:flex-row gap-3" method="get">
          <input name="q" defaultValue={q} placeholder="Cari nama, username, atau email" className="reksa-input" />
          <button type="submit" className="reksa-btn reksa-btn-primary">
            Cari Akun
          </button>
        </form>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5 w-full" style={{ marginBottom: 20 }}>
        {totals.map(({ role, total }) => (
          <div className="md-card" key={role} style={{ padding: "16px 18px", borderRadius: 14 }}>
            <p style={{ fontSize: 12, fontWeight: 600, color: "var(--md-on-surface-variant)", margin: 0 }}>
              {role === "admin" ? "Super Admin" : roleLabels[role]}
            </p>
            <strong style={{ display: "block", marginTop: 6, fontSize: 28, color: "var(--md-on-surface)", fontVariantNumeric: "tabular-nums" }}>
              {total}
            </strong>
          </div>
        ))}
      </div>

      <div className="md-card" style={{ overflow: "hidden", borderRadius: 14 }}>
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 1040 }}>
            <thead style={{ background: "var(--md-surface-2)" }}>
              <tr>
                {["Nama Pengguna", "Username", "Email", "Peran", "Status", "Login Terakhir", "Aksi"].map((heading) => (
                  <th
                    key={heading}
                    style={{
                      padding: "12px 16px",
                      textAlign: "left",
                      fontSize: 11.5,
                      fontWeight: 700,
                      textTransform: "uppercase",
                      letterSpacing: "0.04em",
                      color: "var(--md-on-surface-variant)",
                      borderBottom: "1px solid var(--md-outline-variant)",
                    }}
                  >
                    {heading}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {users.map((user: any) => (
                <tr
                  className="account-table-row"
                  key={String(user._id)}
                  style={{ borderBottom: "1px solid var(--md-outline-variant)" }}
                >
                  <td style={{ padding: "14px 16px", fontWeight: 700, color: "var(--md-on-surface)" }}>
                    {user.name}
                  </td>
                  <td style={{ padding: "14px 16px", color: "var(--md-on-surface-variant)", fontSize: 13 }}>
                    {user.username}
                  </td>
                  <td style={{ padding: "14px 16px", color: "var(--md-on-surface-variant)", fontSize: 13 }}>
                    {user.email || "-"}
                  </td>
                  <td style={{ padding: "14px 16px" }}>{roleBadge(user.role)}</td>
                  <td style={{ padding: "14px 16px", textTransform: "capitalize", fontSize: 13, color: "var(--md-on-surface)" }}>
                    {user.status}
                  </td>
                  <td style={{ padding: "14px 16px", color: "var(--md-on-surface-variant)", fontSize: 12.5 }}>
                    {formatDate(user.lastLoginAt)}
                  </td>
                  <td style={{ padding: "14px 16px", minWidth: 280 }}>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr auto", gap: 8, marginBottom: 8 }}>
                      <form action={resetManagerPassword} style={{ display: "contents" }}>
                        <input type="hidden" name="id" value={String(user._id)} />
                        <input
                          name="password"
                          type="password"
                          placeholder="Password baru"
                          minLength={6}
                          required
                          className="reksa-input"
                          style={{ minHeight: 34, padding: "6px 10px", fontSize: 12.5 }}
                        />
                        <button
                          type="submit"
                          className="reksa-btn"
                          style={{
                            minHeight: 34,
                            padding: "0 12px",
                            fontSize: 12,
                            background: "var(--md-warning-container)",
                            color: "var(--md-warning)",
                            borderColor: "color-mix(in srgb, var(--md-warning) 28%, transparent)",
                          }}
                        >
                          Reset
                        </button>
                      </form>
                    </div>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr auto", gap: 8 }}>
                      <form action={deleteManagerUser} style={{ display: "contents" }}>
                        <input type="hidden" name="id" value={String(user._id)} />
                        <input
                          name="confirmation"
                          placeholder="Ketik HAPUS"
                          required
                          className="reksa-input"
                          style={{ minHeight: 34, padding: "6px 10px", fontSize: 12.5 }}
                        />
                        <button type="submit" className="reksa-btn reksa-btn-danger" style={{ minHeight: 34, padding: "0 12px", fontSize: 12 }}>
                          Hapus
                        </button>
                      </form>
                    </div>
                  </td>
                </tr>
              ))}
              {users.length === 0 && (
                <tr>
                  <td colSpan={7} style={{ padding: 28, textAlign: "center", color: "var(--md-on-surface-variant)" }}>
                    Tidak ada akun pengelola yang sesuai dengan pencarian.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
