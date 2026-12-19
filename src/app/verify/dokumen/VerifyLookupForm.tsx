"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

function extractToken(rawInput: string): string {
  const trimmed = rawInput.trim();
  if (!trimmed) return "";

  try {
    const parsed = new URL(trimmed);
    const segments = parsed.pathname.split("/").filter(Boolean);
    const docIdx = segments.indexOf("dokumen");
    if (docIdx !== -1 && segments[docIdx + 1]) {
      return decodeURIComponent(segments[docIdx + 1]).trim();
    }
    return decodeURIComponent(segments[segments.length - 1] ?? "").trim();
  } catch {
    return trimmed.replace(/^\/+|\/+$/g, "");
  }
}

export function VerifyLookupForm() {
  const router = useRouter();
  const [input, setInput] = useState("");
  const [error, setError] = useState("");

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const token = extractToken(input);

    if (!token || token.toLowerCase() === "cek") {
      setError("Masukkan kode token dokumen yang valid (bukan teks 'cek').");
      return;
    }

    setError("");
    router.push(`/verify/dokumen/${encodeURIComponent(token)}`);
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      {error && (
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
      )}

      <div className="auth-field">
        <label htmlFor="doc-token">Kode Token atau Tautan QR</label>
        <div className="auth-input-wrap">
          <span className="auth-input-icon" aria-hidden="true">
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
          </span>
          <input
            id="doc-token"
            name="token"
            type="text"
            placeholder="Contoh: 8f3a9c2e-... atau tempel URL verifikasi"
            value={input}
            onChange={(e) => {
              setInput(e.target.value);
              if (error) setError("");
            }}
            autoComplete="off"
            required
          />
        </div>
      </div>

      <button
        type="submit"
        className="inline-flex w-full items-center justify-center gap-2 px-5 font-bold transition-opacity hover:opacity-90"
        style={{
          minHeight: "var(--md-btn-height)",
          borderRadius: "var(--md-radius-btn)",
          backgroundColor: "var(--md-primary)",
          color: "var(--md-on-primary)",
          fontSize: 14,
          border: "none",
        }}
      >
        <span>Periksa Keaslian Dokumen</span>
        <span aria-hidden="true">→</span>
      </button>
    </form>
  );
}
