"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { IconAlertTriangle, IconCheckCircle, IconClose, IconInfo, IconXCircle } from "./DashboardIcons";

type ToastTone = "success" | "error" | "info" | "warning";

type ToastItem = {
  id: number;
  tone: ToastTone;
  message: string;
};

type ConfirmOptions = {
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: "primary" | "danger" | "warning";
};

type PromptOptions = {
  title: string;
  message?: string;
  placeholder?: string;
  defaultValue?: string;
  confirmLabel?: string;
  cancelLabel?: string;
};

type FeedbackContextValue = {
  toast: {
    success: (message: string) => void;
    error: (message: string) => void;
    info: (message: string) => void;
    warning: (message: string) => void;
  };
  confirm: (options: ConfirmOptions) => Promise<boolean>;
  prompt: (options: PromptOptions) => Promise<string | null>;
};

const FeedbackContext = createContext<FeedbackContextValue | null>(null);

export function useFeedback() {
  const ctx = useContext(FeedbackContext);
  if (!ctx) {
    return {
      toast: {
        success: (msg: string) => console.info("[toast:success]", msg),
        error: (msg: string) => console.error("[toast:error]", msg),
        info: (msg: string) => console.info("[toast:info]", msg),
        warning: (msg: string) => console.warn("[toast:warning]", msg),
      },
      confirm: async (opts: ConfirmOptions) => window.confirm(opts.message),
      prompt: async (opts: PromptOptions) => window.prompt(opts.message || opts.title, opts.defaultValue || ""),
    };
  }
  return ctx;
}

export function FeedbackProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [confirmState, setConfirmState] = useState<(ConfirmOptions & { resolve: (val: boolean) => void }) | null>(null);
  const [promptState, setPromptState] = useState<(PromptOptions & { resolve: (val: string | null) => void }) | null>(null);
  const [promptValue, setPromptValue] = useState("");

  const pushToast = useCallback((tone: ToastTone, message: string) => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((prev) => [...prev.slice(-3), { id, tone, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  }, []);

  const dismissToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const confirm = useCallback((options: ConfirmOptions) => {
    return new Promise<boolean>((resolve) => {
      setConfirmState({ ...options, resolve });
    });
  }, []);

  const prompt = useCallback((options: PromptOptions) => {
    setPromptValue(options.defaultValue ?? "");
    return new Promise<string | null>((resolve) => {
      setPromptState({ ...options, resolve });
    });
  }, []);

  const closeConfirm = (result: boolean) => {
    confirmState?.resolve(result);
    setConfirmState(null);
  };

  const closePrompt = (result: string | null) => {
    promptState?.resolve(result);
    setPromptState(null);
  };

  useEffect(() => {
    if (!confirmState && !promptState) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (confirmState) closeConfirm(false);
        if (promptState) closePrompt(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  const value: FeedbackContextValue = {
    toast: {
      success: (m) => pushToast("success", m),
      error: (m) => pushToast("error", m),
      info: (m) => pushToast("info", m),
      warning: (m) => pushToast("warning", m),
    },
    confirm,
    prompt,
  };

  const toneMeta: Record<ToastTone, { color: string; bg: string; icon: React.ReactNode }> = {
    success: { color: "var(--md-success)", bg: "var(--md-success-container)", icon: <IconCheckCircle size={18} /> },
    error: { color: "var(--md-error)", bg: "var(--md-error-container)", icon: <IconXCircle size={18} /> },
    warning: { color: "var(--md-warning)", bg: "var(--md-warning-container)", icon: <IconAlertTriangle size={18} /> },
    info: { color: "var(--md-info)", bg: "var(--md-info-container)", icon: <IconInfo size={18} /> },
  };

  return (
    <FeedbackContext.Provider value={value}>
      {children}

      {/* Toast Stack */}
      {toasts.length > 0 && (
        <div
          aria-live="polite"
          style={{
            position: "fixed",
            right: 20,
            bottom: 20,
            zIndex: 1200,
            display: "flex",
            flexDirection: "column",
            gap: 10,
            maxWidth: "min(380px, calc(100vw - 32px))",
          }}
        >
          {toasts.map((t) => {
            const meta = toneMeta[t.tone];
            return (
              <div
                key={t.id}
                role="status"
                style={{
                  display: "flex",
                  alignItems: "flex-start",
                  gap: 10,
                  padding: "12px 14px",
                  borderRadius: 10,
                  background: "var(--md-surface-1)",
                  border: "1px solid var(--md-outline-variant)",
                  boxShadow: "var(--md-shadow-2)",
                  color: "var(--md-on-surface)",
                  fontSize: 13,
                  lineHeight: 1.45,
                }}
              >
                <span style={{ color: meta.color, display: "flex", marginTop: 1, flexShrink: 0 }}>{meta.icon}</span>
                <span style={{ flex: 1, fontWeight: 500 }}>{t.message}</span>
                <button
                  type="button"
                  onClick={() => dismissToast(t.id)}
                  aria-label="Tutup notifikasi"
                  style={{
                    background: "transparent",
                    border: "none",
                    color: "var(--md-on-surface-variant)",
                    padding: 2,
                    display: "flex",
                    cursor: "pointer",
                  }}
                >
                  <IconClose size={15} />
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* Confirm Dialog */}
      {confirmState && (
        <div
          role="dialog"
          aria-modal="true"
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 1300,
            background: "rgba(4, 15, 34, 0.56)",
            backdropFilter: "blur(4px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 16,
          }}
          onClick={() => closeConfirm(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: "min(440px, 100%)",
              background: "var(--md-surface-1)",
              border: "1px solid var(--md-outline-variant)",
              borderRadius: 16,
              padding: 24,
              boxShadow: "var(--md-shadow-3)",
              color: "var(--md-on-surface)",
            }}
          >
            <h3 style={{ fontSize: 17, fontWeight: 700, marginBottom: 8 }}>{confirmState.title}</h3>
            <p style={{ fontSize: 13.5, lineHeight: 1.55, color: "var(--md-on-surface-variant)", marginBottom: 20 }}>
              {confirmState.message}
            </p>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
              <button
                type="button"
                onClick={() => closeConfirm(false)}
                className="reksa-btn reksa-btn-secondary"
              >
                {confirmState.cancelLabel || "Batal"}
              </button>
              <button
                type="button"
                onClick={() => closeConfirm(true)}
                className="reksa-btn"
                style={{
                  background:
                    confirmState.tone === "danger"
                      ? "var(--md-error)"
                      : confirmState.tone === "warning"
                      ? "var(--md-warning)"
                      : "var(--md-primary)",
                  color: confirmState.tone === "danger" ? "#ffffff" : "var(--md-on-primary)",
                }}
              >
                {confirmState.confirmLabel || "Ya, Lanjutkan"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Prompt Dialog */}
      {promptState && (
        <div
          role="dialog"
          aria-modal="true"
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 1300,
            background: "rgba(4, 15, 34, 0.56)",
            backdropFilter: "blur(4px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 16,
          }}
          onClick={() => closePrompt(null)}
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={(e) => {
              e.preventDefault();
              closePrompt(promptValue.trim() ? promptValue.trim() : null);
            }}
            style={{
              width: "min(440px, 100%)",
              background: "var(--md-surface-1)",
              border: "1px solid var(--md-outline-variant)",
              borderRadius: 16,
              padding: 24,
              boxShadow: "var(--md-shadow-3)",
              color: "var(--md-on-surface)",
            }}
          >
            <h3 style={{ fontSize: 17, fontWeight: 700, marginBottom: 6 }}>{promptState.title}</h3>
            {promptState.message && (
              <p style={{ fontSize: 13, lineHeight: 1.5, color: "var(--md-on-surface-variant)", marginBottom: 14 }}>
                {promptState.message}
              </p>
            )}
            <input
              type="text"
              autoFocus
              value={promptValue}
              onChange={(e) => setPromptValue(e.target.value)}
              placeholder={promptState.placeholder || ""}
              className="reksa-input"
              style={{ marginBottom: 20 }}
            />
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
              <button
                type="button"
                onClick={() => closePrompt(null)}
                className="reksa-btn reksa-btn-secondary"
              >
                {promptState.cancelLabel || "Batal"}
              </button>
              <button type="submit" className="reksa-btn reksa-btn-primary">
                {promptState.confirmLabel || "Simpan"}
              </button>
            </div>
          </form>
        </div>
      )}
    </FeedbackContext.Provider>
  );
}
