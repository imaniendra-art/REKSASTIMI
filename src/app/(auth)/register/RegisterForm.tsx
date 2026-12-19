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
  const [showPassword, setShowPassword] = useState(false);
  const [prodi] = useState("S1 Manajemen");
  const [concentration, setConcentration] = useState(initialConcentration);
  const [pendidikanTerakhir, setPendidikanTerakhir] = useState("SMA/SMK/MA");

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const usernamePreview = normalizeUsernamePreview(username);
  const passwordTooShort = password.length > 0 && password.length < 6;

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

      router.push(data.redirectUrl || "/dashboard/mahasiswa/keuangan");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Gagal melakukan registrasi.");
    } finally {
      setLoading(false);
    }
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
            className="auth-reg-input"
          />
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
            <span className="text-[11px] font-medium" style={{ color: "var(--md-on-surface-variant)" }}>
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
              "Otomatis diberi awalan rpl- (kosongkan untuk dibuat sistem)."
            )}
          </p>
        </div>
      </div>

      {/* Baris 4: Password Akun */}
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
            {showPassword ? (
              <>
                <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
                  <line x1="1" y1="1" x2="23" y2="23" />
                </svg>
                <span>Tutup</span>
              </>
            ) : (
              <>
                <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                  <circle cx="12" cy="12" r="3" />
                </svg>
                <span>Lihat</span>
              </>
            )}
          </button>
        </div>
        <p
          id="password-hint"
          className="auth-hint"
          style={passwordTooShort ? { color: "var(--md-error)", fontWeight: 700 } : undefined}
        >
          {passwordTooShort
            ? `Kurang ${6 - password.length} karakter lagi (minimal 6 karakter).`
            : "Gunakan kombinasi huruf dan angka minimal 6 karakter."}
        </p>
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
            <span>Daftar &amp; Lanjut ke Pembayaran</span>
            <span aria-hidden="true">→</span>
          </>
        )}
      </button>
    </form>
  );
}
