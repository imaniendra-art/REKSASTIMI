"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { unlockFinanceAction, type FinanceAuthState } from "./actions";

const initialState: FinanceAuthState = {};

export function FinanceUnlockForm() {
  const [state, formAction, pending] = useActionState(unlockFinanceAction, initialState);
  const [showPassword, setShowPassword] = useState(false);

  return (
    <form action={formAction} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      {state.error ? (
        <div
          role="alert"
          style={{
            padding: "12px 14px",
            borderRadius: 10,
            background: "var(--md-error-container)",
            border: "1px solid var(--md-error)",
            color: "var(--md-error)",
            fontSize: 13.5,
            fontWeight: 700,
          }}
        >
          {state.error}
        </div>
      ) : null}

      <div>
        <label
          htmlFor="finance-username"
          style={{
            display: "block",
            marginBottom: 6,
            fontSize: 13,
            fontWeight: 700,
            color: "var(--md-on-surface)",
          }}
        >
          Username Akun Keuangan
        </label>
        <input
          id="finance-username"
          name="username"
          type="text"
          autoComplete="username"
          required
          placeholder="Masukkan username role keuangan"
          style={{
            width: "100%",
            minHeight: 46,
            padding: "0 14px",
            borderRadius: 12,
            border: "1.5px solid var(--md-outline-variant)",
            background: "var(--md-surface-2)",
            color: "var(--md-on-surface)",
            fontSize: 16,
            fontWeight: 600,
            outline: "none",
            boxSizing: "border-box",
          }}
        />
      </div>

      <div>
        <label
          htmlFor="finance-password"
          style={{
            display: "block",
            marginBottom: 6,
            fontSize: 13,
            fontWeight: 700,
            color: "var(--md-on-surface)",
          }}
        >
          Password Akun Keuangan
        </label>
        <div style={{ position: "relative" }}>
          <input
            id="finance-password"
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            required
            placeholder="Masukkan password akun keuangan"
            style={{
              width: "100%",
              minHeight: 46,
              padding: "0 86px 0 14px",
              borderRadius: 12,
              border: "1.5px solid var(--md-outline-variant)",
              background: "var(--md-surface-2)",
              color: "var(--md-on-surface)",
              fontSize: 16,
              fontWeight: 600,
              outline: "none",
              boxSizing: "border-box",
            }}
          />
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? "Sembunyikan password" : "Lihat password"}
            style={{
              position: "absolute",
              right: 6,
              top: "50%",
              transform: "translateY(-50%)",
              minHeight: 34,
              padding: "0 10px",
              borderRadius: 8,
              border: "1px solid var(--md-outline-variant)",
              background: "var(--md-surface-1)",
              color: "var(--md-on-surface-variant)",
              fontSize: 12,
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            {showPassword ? "Tutup" : "Lihat"}
          </button>
        </div>
      </div>

      <button
        type="submit"
        disabled={pending}
        className="reksa-btn reksa-btn-primary"
        style={{ width: "100%", minHeight: 46, fontSize: 14, marginTop: 4 }}
      >
        {pending ? "Memverifikasi Akun Keuangan..." : "Masuk sebagai Akun Keuangan"}
      </button>

      <Link
        href="/dashboard/admin"
        className="reksa-btn reksa-btn-secondary"
        style={{ width: "100%", minHeight: 42, fontSize: 13.5, textDecoration: "none" }}
      >
        ← Kembali ke Dashboard Admin
      </Link>
    </form>
  );
}
