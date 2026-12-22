"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

function normalizeUsernamePreview(raw: string): string {
  const cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/^rpl-/, "")
    .replace(/[^a-z0-9._-]/g, "");
  return cleaned ? `rpl-${cleaned}` : "";
}

export function RegisterForm({
  initialConcentration = "Manajemen SDM",
}: {
  initialConcentration?: string;
}) {
  const [name, setName] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [prodi] = useState("S1 Manajemen");
  const [concentration, setConcentration] = useState(initialConcentration);
  const [pendidikanTerakhir, setPendidikanTerakhir] = useState("SMA/SMK/MA");

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [registeredInfo, setRegisteredInfo] = useState<{ username: string; redirectUrl: string } | null>(null);
  const [copied, setCopied] = useState(false);
  const router = useRouter();

  const usernamePreview = normalizeUsernamePreview(username);
  const passwordTooShort = password.length > 0 && password.length < 6;
  const passwordMismatch = confirmPassword.length > 0 && confirmPassword !== password;

  async function handleCopyUsername() {
    if (!registeredInfo) return;
    try {
      await navigator.clipboard.writeText(registeredInfo.username);
    } catch {
      // Clipboard API may be unavailable on insecure origins; user can still read and copy manually.
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");

    const waDigits = whatsapp.replace(/\D/g, "");
    if (waDigits.length < 9 || waDigits.length > 15) {
      setError("Nomor WhatsApp tidak valid. Masukkan 9–15 digit angka aktif.");
      return;
    }

    if (password.length < 6) {
      setError("Password minimal 6 karakter.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Ulangi password belum sama. Periksa kembali ketikan password Anda.");
      return;
    }

    setLoading(true);

    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          whatsapp,
          email,
          username,
          password,
          prodi,
          concentration,
          pendidikanTerakhir,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || "Gagal melakukan registrasi.");
      }

      if (data.username) {
        setRegisteredInfo({
          username: String(data.username),
          redirectUrl: data.redirectUrl || "/dashboard/mahasiswa/keuangan",
        });
      } else {
        router.push(data.redirectUrl || "/dashboard/mahasiswa/keuangan");
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Gagal melakukan registrasi.");
    } finally {
      setLoading(false);
    }
  }

  if (registeredInfo) {
    return (
      <div
        role="status"
        style={{
          display: "flex",
          flexDirection: "column",
          gap: 16,
          padding: "20px",
          borderRadius: 16,
          background: "var(--md-success-container)",
          border: "1.5px solid var(--md-success)",
        }}
      >
        <div>
          <p
            style={{
              margin: 0,
              fontSize: 12,
              fontWeight: 800,
              textTransform: "uppercase",
              letterSpacing: "0.06em",
              color: "var(--md-success)",
            }}
          >
            Pendaftaran Berhasil
          </p>
          <h3 style={{ margin: "4px 0 6px", fontSize: 19, fontWeight: 900, color: "var(--md-on-surface)" }}>
            Catat Username Login Anda
          </h3>
          <p style={{ margin: 0, fontSize: 14, lineHeight: 1.55, color: "var(--md-on-surface-variant)" }}>
            Simpan username di bawah ini agar mudah masuk kembali nanti dari HP maupun laptop.
          </p>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
            flexWrap: "wrap",
            padding: "14px 16px",
            borderRadius: 12,
            background: "var(--md-surface-1)",
            border: "1px solid var(--md-outline-variant)",
          }}
        >
          <code
            style={{
              fontSize: 18,
              fontWeight: 900,
              color: "var(--md-primary)",
              letterSpacing: "0.01em",
              wordBreak: "break-all",
            }}
          >
            {registeredInfo.username}
          </code>
          <button
            type="button"
            onClick={handleCopyUsername}
            className="reksa-btn reksa-btn-secondary"
            style={{ minHeight: 40, fontSize: 13 }}
          >
            {copied ? "✓ Disalin" : "Salin Username"}
          </button>
        </div>

        <button
          type="button"
          className="auth-submit"
          onClick={() => router.push(registeredInfo.redirectUrl)}
        >
          <span>Lanjut ke Pembayaran &amp; Unggah Berkas</span>
          <span aria-hidden="true">→</span>
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="auth-form">
      {error ? (
        <div className="auth-alert" role="alert">
          <svg
            aria-hidden="true"
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="shrink-0"
          >
            <circle cx="12" cy="12" r="10" />
            <line x1="12" y1="8" x2="12" y2="12" />
            <line x1="12" y1="16" x2="12.01" y2="16" />
          </svg>
          <span>{error}</span>
        </div>
      ) : null}

      {/* Baris 1: Nama Lengkap & No WhatsApp */}
      <div className="auth-reg-row">
        <div className="auth-field">
          <label htmlFor="name">
            Nama Lengkap <span style={{ color: "var(--md-error)" }}>*</span>
          </label>
          <input
            id="name"
            name="name"
            type="text"
            autoComplete="name"
            required
            placeholder="Sesuai KTP"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="auth-reg-input"
          />
        </div>
        <div className="auth-field">
          <label htmlFor="whatsapp">
            No. WhatsApp Aktif <span style={{ color: "var(--md-error)" }}>*</span>
          </label>
          <input
            id="whatsapp"
            name="whatsapp"
            type="tel"
            autoComplete="tel"
            inputMode="tel"
            required
            placeholder="0812xxxxxxxx"
            value={whatsapp}
            onChange={(e) => setWhatsapp(e.target.value)}
            aria-describedby="whatsapp-hint"
            className="auth-reg-input"
          />
          <p id="whatsapp-hint" className="auth-hint">
            Dipakai panitia untuk konfirmasi verifikasi.
          </p>
        </div>
      </div>

      {/* Baris 2: Pilihan Konsentrasi & Pendidikan Terakhir */}
      <div className="auth-reg-row">
        <div className="auth-field">
          <label htmlFor="concentration">
            Pilihan Konsentrasi <span style={{ color: "var(--md-error)" }}>*</span>
          </label>
          <select
            id="concentration"
            name="concentration"
            required
            value={concentration}
            onChange={(e) => setConcentration(e.target.value)}
            className="auth-reg-input"
          >
            <option value="Manajemen SDM">Manajemen SDM</option>
            <option value="Manajemen Keuangan">Manajemen Keuangan</option>
            <option value="Manajemen Pemasaran">Manajemen Pemasaran</option>
            <option value="Pengembangan Bisnis">Kewirausahaan &amp; Operasional</option>
          </select>
        </div>
        <div className="auth-field">
          <label htmlFor="pendidikanTerakhir">
            Pendidikan Terakhir <span style={{ color: "var(--md-error)" }}>*</span>
          </label>
          <select
            id="pendidikanTerakhir"
            name="pendidikanTerakhir"
            value={pendidikanTerakhir}
            onChange={(e) => setPendidikanTerakhir(e.target.value)}
            className="auth-reg-input"
          >
            <option value="SMA/SMK/MA">SMA / SMK / MA</option>
            <option value="Diploma (D1/D2/D3)">Diploma (D1/D2/D3)</option>
            <option value="Pindahan S1">Pindahan S1</option>
            <option value="Lainnya">Lainnya</option>
          </select>
        </div>
      </div>

      {/* Baris 3: Email & Username */}
      <div className="auth-reg-row">
        <div className="auth-field">
          <label htmlFor="email">
            Alamat Email Aktif <span style={{ color: "var(--md-error)" }}>*</span>
          </label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            required
            placeholder="nama@email.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="auth-reg-input"
          />
        </div>
        <div className="auth-field">
          <label htmlFor="username">
            Username Akun{" "}
            <span className="text-[12px] font-medium" style={{ color: "var(--md-on-surface-variant)" }}>
              (Opsional)
            </span>
          </label>
          <input
            id="username"
            name="username"
            type="text"
            autoComplete="username"
            placeholder="Contoh: budisantoso"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            aria-describedby="username-hint"
            className="auth-reg-input"
          />
          <p id="username-hint" className="auth-hint">
            {usernamePreview ? (
              <>
                Username login Anda: <strong>{usernamePreview}</strong>
              </>
            ) : (
              "Otomatis diberi awalan rpl- (ditampilkan setelah daftar)."
            )}
          </p>
        </div>
      </div>

      {/* Baris 4: Password & Konfirmasi Password */}
      <div className="auth-reg-row">
        <div className="auth-field">
          <label htmlFor="password">
            Password Akun <span style={{ color: "var(--md-error)" }}>*</span>
          </label>
          <div className="auth-input-wrap">
            <input
              id="password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              required
              minLength={6}
              placeholder="Minimal 6 karakter"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              aria-describedby="password-hint"
              aria-invalid={passwordTooShort}
              className="auth-reg-input auth-reg-password"
            />
            <button
              type="button"
              className="auth-password-toggle"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? "Sembunyikan password" : "Lihat password"}
              aria-pressed={showPassword}
            >
              <span>{showPassword ? "Tutup" : "Lihat"}</span>
            </button>
          </div>
          <p
            id="password-hint"
            className="auth-hint"
            style={passwordTooShort ? { color: "var(--md-error)", fontWeight: 700 } : undefined}
          >
            {passwordTooShort
              ? `Kurang ${6 - password.length} karakter lagi.`
              : "Minimal 6 karakter (huruf/angka)."}
          </p>
        </div>

        <div className="auth-field">
          <label htmlFor="confirmPassword">
            Ulangi Password <span style={{ color: "var(--md-error)" }}>*</span>
          </label>
          <input
            id="confirmPassword"
            name="confirmPassword"
            type={showPassword ? "text" : "password"}
            autoComplete="new-password"
            required
            minLength={6}
            placeholder="Ketik ulang password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            aria-describedby="confirm-password-hint"
            aria-invalid={passwordMismatch}
            className="auth-reg-input"
          />
          <p
            id="confirm-password-hint"
            className="auth-hint"
            style={passwordMismatch ? { color: "var(--md-error)", fontWeight: 700 } : undefined}
          >
            {passwordMismatch ? "Password belum sama." : "Pastikan sama agar tidak salah ketik."}
          </p>
        </div>
      </div>

      {/* Submit Button */}
      <button type="submit" disabled={loading} className="auth-submit">
        {loading ? (
          <>
            <svg
              aria-hidden="true"
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="auth-spinner"
            >
              <circle cx="12" cy="12" r="10" strokeDasharray="32" strokeDashoffset="12" />
            </svg>
            <span>Membuat Akun &amp; Menyiapkan...</span>
          </>
        ) : (
          <>
            <span>Buat Akun &amp; Lanjutkan</span>
            <span aria-hidden="true">→</span>
          </>
        )}
      </button>
    </form>
  );
}
