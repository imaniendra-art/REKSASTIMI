"use client";

import { useEffect, useState } from "react";
import { IconClose, IconDownload } from "./DashboardIcons";

type FilePreviewModalProps = {
  isOpen: boolean;
  fileUrl: string | null;
  title?: string;
  subtitle?: string;
  onClose: () => void;
};

function isLocalUpload(url: string) {
  return url.startsWith("/uploads/");
}

function getFileExtension(url: string) {
  const clean = url.split("?")[0].split("#")[0];
  const idx = clean.lastIndexOf(".");
  return idx >= 0 ? clean.slice(idx).toLowerCase() : "";
}

function base64ToBlobUrl(base64: string, contentType: string): string {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const blob = new Blob([bytes], { type: contentType });
  return URL.createObjectURL(blob);
}

export function FilePreviewModal({
  isOpen,
  fileUrl,
  title = "Pratinjau Bukti Pembayaran",
  subtitle,
  onClose,
}: FilePreviewModalProps) {
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  const ext = fileUrl ? getFileExtension(fileUrl) : "";
  const isPdf = ext === ".pdf";
  const isImage = [".jpg", ".jpeg", ".png", ".webp", ".gif"].includes(ext);
  const local = Boolean(fileUrl && isLocalUpload(fileUrl));

  useEffect(() => {
    if (!isOpen || !fileUrl || !local || (!isPdf && !isImage)) {
      setBlobUrl(null);
      setLoadError("");
      setLoading(false);
      return;
    }

    let cancelled = false;
    let createdUrl: string | null = null;

    setLoading(true);
    setLoadError("");
    setBlobUrl(null);

    fetch(`/api/files/preview?file=${encodeURIComponent(fileUrl)}&format=json`, {
      credentials: "same-origin",
    })
      .then(async (res) => {
        const json = await res.json().catch(() => null);
        if (!res.ok || !json?.data || !json?.contentType) {
          throw new Error(json?.message || "Gagal memuat pratinjau file.");
        }
        return json as { contentType: string; data: string };
      })
      .then((json) => {
        if (cancelled) return;
        createdUrl = base64ToBlobUrl(json.data, json.contentType);
        setBlobUrl(createdUrl);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setLoadError(err instanceof Error ? err.message : "Gagal memuat pratinjau file.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
      if (createdUrl) {
        URL.revokeObjectURL(createdUrl);
      }
    };
  }, [isOpen, fileUrl, local, isPdf, isImage]);

  if (!isOpen || !fileUrl) return null;

  const isSafeUrl = isLocalUpload(fileUrl) || /^https?:\/\//i.test(fileUrl);
  if (!isSafeUrl) return null;

  const directPreviewUrl = local
    ? blobUrl || `/api/files/preview?file=${encodeURIComponent(fileUrl)}`
    : fileUrl;
  const downloadUrl = local
    ? `/api/files/preview?file=${encodeURIComponent(fileUrl)}&download=1`
    : fileUrl;
  const activeSrc = local ? blobUrl : fileUrl;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={onClose}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 1350,
        background: "rgba(4, 15, 34, 0.68)",
        backdropFilter: "blur(4px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 16,
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: "min(960px, 100%)",
          height: isPdf ? "min(88vh, 820px)" : "auto",
          maxHeight: "90vh",
          background: "var(--md-surface-1)",
          border: "1px solid var(--md-outline-variant)",
          borderRadius: 16,
          boxShadow: "var(--md-shadow-3)",
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
        }}
      >
        {/* Header */}
        <div
          style={{
            padding: "14px 18px",
            background: "var(--md-surface-2)",
            borderBottom: "1px solid var(--md-outline-variant)",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
            flexShrink: 0,
          }}
        >
          <div style={{ minWidth: 0 }}>
            <h3
              style={{
                margin: 0,
                fontSize: 15.5,
                fontWeight: 800,
                color: "var(--md-on-surface)",
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
              }}
            >
              {title}
            </h3>
            {subtitle && (
              <p
                style={{
                  margin: "2px 0 0",
                  fontSize: 12,
                  color: "var(--md-on-surface-variant)",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                }}
              >
                {subtitle}
              </p>
            )}
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 8, flexShrink: 0 }}>
            <a
              href={downloadUrl}
              download
              className="reksa-btn reksa-btn-primary"
              style={{ minHeight: 36, padding: "0 14px", fontSize: 12.5, textDecoration: "none" }}
            >
              <IconDownload size={14} />
              <span>Unduh</span>
            </a>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup pratinjau"
              className="reksa-btn reksa-btn-secondary"
              style={{ minHeight: 36, padding: "0 10px" }}
            >
              <IconClose size={16} />
            </button>
          </div>
        </div>

        {/* Body */}
        <div
          style={{
            flex: 1,
            minHeight: 280,
            overflow: "auto",
            background: "var(--md-surface-2)",
            display: "flex",
            alignItems: isPdf && activeSrc ? "stretch" : "center",
            justifyContent: "center",
            padding: isPdf && activeSrc ? 0 : 20,
          }}
        >
          {loading ? (
            <p style={{ margin: 0, fontSize: 14, fontWeight: 600, color: "var(--md-on-surface-variant)" }}>
              Memuat pratinjau berkas...
            </p>
          ) : loadError ? (
            <div style={{ textAlign: "center", padding: 24, color: "var(--md-on-surface-variant)" }}>
              <p style={{ margin: "0 0 12px", fontSize: 14, fontWeight: 600, color: "var(--md-error)" }}>
                {loadError}
              </p>
              <a
                href={downloadUrl}
                download
                className="reksa-btn reksa-btn-primary"
                style={{ textDecoration: "none" }}
              >
                <IconDownload size={14} />
                <span>Unduh File</span>
              </a>
            </div>
          ) : isPdf && activeSrc ? (
            <iframe
              src={activeSrc}
              title={title}
              style={{
                width: "100%",
                height: "100%",
                minHeight: 480,
                border: "none",
                background: "var(--md-surface-1)",
              }}
            />
          ) : isImage && activeSrc ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={activeSrc}
              alt={title}
              style={{
                maxWidth: "100%",
                maxHeight: "72vh",
                objectFit: "contain",
                borderRadius: 10,
                boxShadow: "var(--md-shadow-1)",
              }}
            />
          ) : (
            <div style={{ textAlign: "center", padding: 24, color: "var(--md-on-surface-variant)" }}>
              <p style={{ margin: "0 0 12px", fontSize: 14, fontWeight: 600 }}>
                Format file ini belum dapat dipratinjau langsung di layar.
              </p>
              <a
                href={downloadUrl}
                download
                className="reksa-btn reksa-btn-primary"
                style={{ textDecoration: "none" }}
              >
                <IconDownload size={14} />
                <span>Unduh File</span>
              </a>
            </div>
          )}
        </div>

        {/* Footer */}
        <div
          style={{
            padding: "10px 18px",
            borderTop: "1px solid var(--md-outline-variant)",
            background: "var(--md-surface-1)",
            display: "flex",
            alignItems: "center",
            justifyContent: isPdf ? "flex-end" : "space-between",
            gap: 12,
            flexWrap: "wrap",
            flexShrink: 0,
          }}
        >
          {!isPdf && (
            <span style={{ fontSize: 12, color: "var(--md-on-surface-variant)" }}>
              Pastikan tulisan nominal, tanggal, dan nama pengirim terlihat jelas.
            </span>
          )}
          <a
            href={directPreviewUrl}
            target="_blank"
            rel="noopener noreferrer"
            style={{
              fontSize: 12.5,
              fontWeight: 700,
              color: "var(--md-primary)",
              textDecoration: "none",
            }}
          >
            Buka di Tab Baru ↗
          </a>
        </div>
      </div>
    </div>
  );
}
