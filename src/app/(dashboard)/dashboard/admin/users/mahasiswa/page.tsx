import { AlertNotice, PageHero } from "@/components/dashboard/UIComponents";
import { connectMongoDB } from "@/lib/mongodb";
import { ApplicantProfile } from "@/models/ApplicantProfile";
import { User } from "@/models/User";
import Link from "next/link";
import { createStudentUser, deleteStudentUser, resetStudentPassword } from "./actions";

type PageProps = {
  searchParams?: Promise<{ q?: string | string[]; status?: string | string[]; message?: string | string[]; create?: string | string[] }>;
};

function getParam(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] ?? "" : value ?? "";
}

function escapeRegex(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function statusBadge(status: string) {
  const isActive = status === "aktif";

  return (
    <span
      style={{
        display: "inline-flex",
        borderRadius: 6,
        padding: "3px 8px",
        background: isActive ? "var(--md-success-container)" : "var(--md-error-container)",
        color: isActive ? "var(--md-success)" : "var(--md-error)",
        fontSize: 11,
        fontWeight: 700,
        textTransform: "uppercase",
      }}
    >
      {status}
    </span>
  );
}

export default async function StudentAccountsPage({ searchParams }: PageProps) {
  await connectMongoDB();
  const params = searchParams ? await searchParams : {};
  const q = getParam(params.q).trim();
  const status = getParam(params.status);
  const message = getParam(params.message);
  const showCreate = getParam(params.create) === "1";
  const regex = q ? new RegExp(escapeRegex(q), "i") : null;

  const users = await User.find({
    role: "mahasiswa",
    ...(regex
      ? {
          $or: [{ name: regex }, { username: regex }, { email: regex }],
        }
      : {}),
  })
    .sort({ name: 1 })
    .lean();

  const profiles = await ApplicantProfile.find({
    userId: { $in: users.map((user: any) => user._id) },
  }).lean();

  const profileByUser = new Map(profiles.map((profile: any) => [String(profile.userId), profile]));
  const activeTotal = users.filter((user: any) => user.status === "aktif").length;
  const inactiveTotal = users.length - activeTotal;

  return (
    <div style={{ width: "100%", margin: "0 auto" }}>
      <PageHero
        title="Daftar Akun Mahasiswa"
        subtitle="Daftar akun mahasiswa RPL STIMI YAPMI Makassar beserta ringkasan profil pendaftaran yang terhubung di REKSA."
        tone="primary"
        rightContent={
          <Link className="reksa-btn reksa-btn-primary" href="/dashboard/admin/users/mahasiswa?create=1#form-mahasiswa">
            Tambah Akun
          </Link>
        }
      />

      {message && <AlertNotice tone={status === "success" ? "success" : "error"} message={message} />}

      {showCreate && (
        <div
          id="form-mahasiswa"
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
              }}
            >
              <div>
                <h2 style={{ fontSize: 16, fontWeight: 700, color: "var(--md-on-surface)", margin: 0 }}>
                  Tambah Akun Mahasiswa
                </h2>
                <p style={{ marginTop: 2, fontSize: 12.5, color: "var(--md-on-surface-variant)", marginBottom: 0 }}>
                  Buat akun mahasiswa dan profil awal pendaftaran.
                </p>
              </div>
              <Link href="/dashboard/admin/users/mahasiswa" className="reksa-btn reksa-btn-secondary" style={{ minHeight: 34, fontSize: 12 }}>
                Tutup
              </Link>
            </div>
            <form action={createStudentUser} style={{ padding: 22 }}>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <input name="name" placeholder="Nama lengkap mahasiswa" required className="reksa-input" />
                <input name="username" placeholder="Username / email login" required className="reksa-input" />
                <input name="email" type="email" placeholder="Email aktif" className="reksa-input" />
                <input name="phone" placeholder="No. WhatsApp" className="reksa-input" />
                <input name="password" type="password" placeholder="Password awal" required minLength={6} className="reksa-input" />
              </div>
              <div style={{ marginTop: 18, display: "flex", justifyContent: "flex-end" }}>
                <button type="submit" className="reksa-btn reksa-btn-primary">
                  Simpan Mahasiswa
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <div className="md-card" style={{ padding: 16, marginBottom: 18, borderRadius: 14 }}>
        <form className="flex flex-col md:flex-row gap-3" method="get">
          <input name="q" defaultValue={q} placeholder="Cari nama, username, atau email mahasiswa" className="reksa-input" />
          <button type="submit" className="reksa-btn reksa-btn-primary">
            Cari Akun
          </button>
        </form>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 w-full" style={{ marginBottom: 20 }}>
        <div className="md-card" style={{ padding: "16px 18px", borderRadius: 14 }}>
          <p style={{ fontSize: 12, fontWeight: 600, color: "var(--md-on-surface-variant)", margin: 0 }}>
            Total Mahasiswa
          </p>
          <strong style={{ display: "block", marginTop: 6, fontSize: 28, color: "var(--md-on-surface)", fontVariantNumeric: "tabular-nums" }}>
            {users.length}
          </strong>
        </div>
        <div className="md-card" style={{ padding: "16px 18px", borderRadius: 14 }}>
          <p style={{ fontSize: 12, fontWeight: 600, color: "var(--md-on-surface-variant)", margin: 0 }}>
            Akun Aktif
          </p>
          <strong style={{ display: "block", marginTop: 6, fontSize: 28, color: "var(--md-success)", fontVariantNumeric: "tabular-nums" }}>
            {activeTotal}
          </strong>
        </div>
        <div className="md-card" style={{ padding: "16px 18px", borderRadius: 14 }}>
          <p style={{ fontSize: 12, fontWeight: 600, color: "var(--md-on-surface-variant)", margin: 0 }}>
            Akun Nonaktif
          </p>
          <strong style={{ display: "block", marginTop: 6, fontSize: 28, color: "var(--md-error)", fontVariantNumeric: "tabular-nums" }}>
            {inactiveTotal}
          </strong>
        </div>
      </div>

      <div className="md-card" style={{ overflow: "hidden", borderRadius: 14 }}>
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 1120 }}>
            <thead style={{ background: "var(--md-surface-2)" }}>
              <tr>
                {["Nama Mahasiswa", "Username", "Email / Kontak", "No. Pendaftar", "Periode", "Status RPL", "Status Akun", "Aksi"].map((heading) => (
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
              {users.map((user: any) => {
                const profile = profileByUser.get(String(user._id));
                const displayName = profile?.identity?.fullName || profile?.nama || user.name;
                const email = profile?.contact?.email || profile?.email || user.email || "-";
                const contact = profile?.contact?.phone || profile?.whatsapp;
                const registrationNumber = profile?.registrationNumber || profile?.noPendaftar || profile?.nim || "-";
                const period = profile?.periodName || profile?.periode || "-";
                const statusRpl = profile?.statusRpl || "-";

                return (
                  <tr
                    className="account-table-row"
                    key={String(user._id)}
                    style={{ borderBottom: "1px solid var(--md-outline-variant)" }}
                  >
                    <td style={{ padding: "14px 16px", fontWeight: 700, color: "var(--md-on-surface)" }}>
                      {displayName}
                    </td>
                    <td style={{ padding: "14px 16px", color: "var(--md-on-surface-variant)", fontSize: 13 }}>
                      {user.username}
                    </td>
                    <td style={{ padding: "14px 16px", color: "var(--md-on-surface-variant)", fontSize: 13 }}>
                      <div>{email}</div>
                      {contact && <small style={{ color: "var(--md-on-surface-variant)" }}>{contact}</small>}
                    </td>
                    <td style={{ padding: "14px 16px", color: "var(--md-on-surface-variant)", fontSize: 13 }}>
                      {registrationNumber}
                    </td>
                    <td style={{ padding: "14px 16px", color: "var(--md-on-surface-variant)", fontSize: 13 }}>
                      {period}
                    </td>
                    <td style={{ padding: "14px 16px", color: "var(--md-on-surface-variant)", fontSize: 12.5 }}>
                      {statusRpl}
                    </td>
                    <td style={{ padding: "14px 16px" }}>{statusBadge(user.status)}</td>
                    <td style={{ padding: "14px 16px", minWidth: 280 }}>
                      <div style={{ display: "grid", gridTemplateColumns: "1fr auto", gap: 8, marginBottom: 8 }}>
                        <form action={resetStudentPassword} style={{ display: "contents" }}>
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
                        <form action={deleteStudentUser} style={{ display: "contents" }}>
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
                );
              })}
              {users.length === 0 && (
                <tr>
                  <td colSpan={8} style={{ padding: 28, textAlign: "center", color: "var(--md-on-surface-variant)" }}>
                    Tidak ada akun mahasiswa yang sesuai dengan pencarian.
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
