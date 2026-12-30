"use client";

import { useEffect, useState, use } from "react";
import { AlertNotice, PageHero } from "@/components/dashboard/UIComponents";
import { useFeedback } from "@/components/dashboard/FeedbackProvider";
import { IconAlertTriangle, IconChevronLeft } from "@/components/dashboard/DashboardIcons";
import Link from "next/link";

type DocDetail = {
  documentType: string;
  label: string;
  status: string;
  documentNumber: string | null;
  manualNumberOverride: boolean;
  readiness: boolean;
  reason: string;
  canPreview: boolean;
  canPrint: boolean;
  existingRplDocument: any;
};

type DetailData = {
  student: { id: string; name: string; username: string };
  profile: { statusRpl: string; progressResultStatus: string } | null;
  period: { name: string; year: number } | null;
  documents: DocDetail[];
  summary: any;
};

export default function DetailPusatDokumenPage({ params }: { params: Promise<{ mahasiswaId: string }> }) {
  const { mahasiswaId } = use(params);
  const { toast, confirm } = useFeedback();

  const [data, setData] = useState<DetailData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [processingDoc, setProcessingDoc] = useState<string | null>(null);

  const fetchData = async () => {
    try {
      setLoading(true);
      const res = await fetch(`/api/admin/dokumen-rpl/${mahasiswaId}`);
      if (!res.ok) throw new Error("Gagal mengambil detail dokumen mahasiswa");
      const json = await res.json();
      setData(json.data);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [mahasiswaId]);

  const handleGenerateMetadata = async (documentType: string) => {
    const ok = await confirm({
      title: "Generate Metadata Dokumen",
      message: `Generate metadata untuk dokumen ${documentType}? Ini akan menandai dokumen sebagai Siap Cetak dan membuat nomor dokumen otomatis.`,
      confirmLabel: "Generate",
    });
    if (!ok) return;

    try {
      setProcessingDoc(documentType);
      setMessage("");
      setError("");

      const res = await fetch(`/api/admin/dokumen-rpl/${mahasiswaId}/generate-metadata`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ documentType }),
      });

      const json = await res.json();
      if (!res.ok) throw new Error(json.message || "Gagal generate metadata");

      const msg = `Metadata ${documentType} berhasil dibuat. Nomor: ${json.documentNumber}`;
      setMessage(msg);
      toast.success(msg);
      fetchData();
    } catch (err: any) {
      setError(err.message);
      toast.error(err.message);
    } finally {
      setProcessingDoc(null);
    }
  };

  if (loading) {
    return (
      <div style={{ padding: 40, textAlign: "center", color: "var(--md-on-surface-variant)" }}>
        Memuat detail dokumen...
      </div>
    );
  }
  if (error && !data) {
    return (
      <div style={{ padding: 12 }}>
        <AlertNotice tone="error" message={error} />
        <Link href="/dashboard/admin/dokumen-rpl" className="reksa-btn reksa-btn-secondary">
          <IconChevronLeft size={14} /> Kembali ke Daftar Dokumen
        </Link>
      </div>
    );
  }

  if (!data) return null;

  return (
    <div style={{ width: "100%", paddingBottom: 40 }}>
      <PageHero
        title="Manajemen Dokumen RPL"
        subtitle={`Atur metadata, nomor dokumen, dan kesiapan cetak untuk mahasiswa ${data.student.name}.`}
        rightContent={
          <Link href="/dashboard/admin/dokumen-rpl" className="reksa-btn reksa-btn-secondary">
            <IconChevronLeft size={15} />
            <span>Kembali ke Daftar Dokumen</span>
          </Link>
        }
      />

      {message && <AlertNotice tone="success" message={message} />}
      {error && <AlertNotice tone="error" message={error} />}

      {/* Info Mahasiswa */}
      <div className="md-card" style={{ padding: 20, marginBottom: 20, borderRadius: 14, display: "flex", flexWrap: "wrap", gap: 20 }}>
        <div style={{ flex: "1 1 280px" }}>
          <h3 style={{ fontSize: 12, fontWeight: 700, color: "var(--md-on-surface-variant)", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: 12 }}>
            Informasi Mahasiswa
          </h3>
          <div style={{ display: "grid", gridTemplateColumns: "110px 1fr", gap: 8, fontSize: 13.5 }}>
            <div style={{ color: "var(--md-on-surface-variant)", fontWeight: 500 }}>Nama:</div>
            <div style={{ fontWeight: 700, color: "var(--md-on-surface)" }}>{data.student.name}</div>
            <div style={{ color: "var(--md-on-surface-variant)", fontWeight: 500 }}>No Reg / NIM:</div>
            <div style={{ fontWeight: 700, color: "var(--md-on-surface)" }}>{data.student.username}</div>
            <div style={{ color: "var(--md-on-surface-variant)", fontWeight: 500 }}>Periode:</div>
            <div style={{ fontWeight: 700, color: "var(--md-on-surface)" }}>{data.period?.name || "-"}</div>
            <div style={{ color: "var(--md-on-surface-variant)", fontWeight: 500 }}>Status RPL:</div>
            <div style={{ fontWeight: 700, color: "var(--md-primary)" }}>{data.profile?.statusRpl || "-"}</div>
          </div>
        </div>

        <div
          style={{
            flex: "1 1 280px",
            background: "var(--md-surface-2)",
            padding: 16,
            borderRadius: 12,
            border: "1px solid var(--md-outline-variant)",
          }}
        >
          <h3 style={{ fontSize: 12, fontWeight: 700, color: "var(--md-on-surface-variant)", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: 12 }}>
            Ringkasan Kesiapan (Prerequisite)
          </h3>
          <ul style={{ margin: 0, padding: 0, listStyle: "none", display: "flex", flexDirection: "column", gap: 8, fontSize: 13 }}>
            {[
              { label: "Data F02", ok: Boolean(data.summary.f02Exists), yes: "Ada", no: "Tidak Ada" },
              { label: "Konfirmasi F03", ok: Boolean(data.summary.isF03Confirmed), yes: "Sudah", no: "Belum" },
              { label: "Profil Penilai", ok: Boolean(data.summary.penilaiProfilesExist), yes: "Lengkap", no: "Tidak Lengkap" },
              { label: "Sanggahan Mahasiswa", ok: Boolean(data.summary.sanggahanAccepted), yes: "Diterima", no: "Belum Ada" },
              { label: "Hasil Konversi Final", ok: data.summary.finalResultStatus === "FINAL", yes: "FINAL", no: "Belum Final" },
            ].map((row) => (
              <li key={row.label} style={{ display: "flex", justifyContent: "space-between" }}>
                <span style={{ color: "var(--md-on-surface-variant)" }}>{row.label}</span>
                <span style={{ fontWeight: 700, color: row.ok ? "var(--md-success)" : "var(--md-error)" }}>
                  {row.ok ? row.yes : row.no}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Cetak Cepat Dokumen SIERRA */}
      <div className="md-card" style={{ padding: 18, marginBottom: 20, borderRadius: 14 }}>
        <h3 style={{ fontSize: 12, fontWeight: 700, color: "var(--md-on-surface-variant)", textTransform: "uppercase", letterSpacing: "0.05em", margin: "0 0 12px" }}>
          Cetak Cepat Berkas Pertanggungjawaban SIERRA
        </h3>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
          <Link
            href={`/dashboard/admin/dokumen-rpl/${mahasiswaId}/bundle`}
            target="_blank"
            className="reksa-btn reksa-btn-primary"
            style={{ minHeight: 36, padding: "0 14px", fontSize: 12.5 }}
          >
            Bundle Lengkap (Urutan 1–11) ↗
          </Link>
          <Link
            href={`/admin/cetak-nilai-asesmen/${mahasiswaId}`}
            target="_blank"
            className="reksa-btn reksa-btn-secondary"
            style={{ minHeight: 36, padding: "0 14px", fontSize: 12.5 }}
          >
            Daftar Nilai Asesmen (Landscape) ↗
          </Link>
          <Link
            href={`/admin/cetak-ba-asesmen/${mahasiswaId}`}
            target="_blank"
            className="reksa-btn reksa-btn-secondary"
            style={{ minHeight: 36, padding: "0 14px", fontSize: 12.5 }}
          >
            BA Asesmen (Per Klaster) ↗
          </Link>
        </div>
      </div>

      {/* Daftar Dokumen */}
      <h3 style={{ fontSize: 15.5, fontWeight: 700, color: "var(--md-on-surface)", marginBottom: 12 }}>
        Daftar Dokumen Output
      </h3>

      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        {data.documents.map((doc) => {
          const isBundle = doc.documentType === "BUNDLE";

          return (
            <div
              key={doc.documentType}
              className="md-card"
              style={{
                padding: 18,
                borderRadius: 12,
                background: isBundle ? "var(--md-surface-2)" : "var(--md-surface-1)",
              }}
            >
              <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "flex-start", gap: 14 }}>
                <div style={{ flex: 1, minWidth: 260 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 6, flexWrap: "wrap" }}>
                    <h4 style={{ fontSize: 15, fontWeight: 700, color: "var(--md-on-surface)", margin: 0 }}>
                      {doc.label}
                    </h4>
                    <span
                      style={{
                        fontSize: 11,
                        fontWeight: 700,
                        padding: "3px 8px",
                        borderRadius: 6,
                        background:
                          doc.status === "Siap Cetak"
                            ? "var(--md-primary-container)"
                            : doc.status === "Sudah Dicetak"
                            ? "var(--md-success-container)"
                            : "var(--md-error-container)",
                        color:
                          doc.status === "Siap Cetak"
                            ? "var(--md-on-primary-container)"
                            : doc.status === "Sudah Dicetak"
                            ? "var(--md-success)"
                            : "var(--md-error)",
                      }}
                    >
                      {doc.status}
                    </span>
                  </div>

                  {doc.documentNumber ? (
                    <div style={{ fontSize: 13, color: "var(--md-on-surface-variant)", marginBottom: 4, fontWeight: 500 }}>
                      No: <span style={{ fontFamily: "monospace", fontSize: 13.5, color: "var(--md-on-surface)" }}>{doc.documentNumber}</span>
                      {doc.manualNumberOverride && (
                        <span
                          style={{
                            marginLeft: 8,
                            fontSize: 10.5,
                            color: "var(--md-warning)",
                            background: "var(--md-warning-container)",
                            padding: "2px 6px",
                            borderRadius: 4,
                            fontWeight: 700,
                          }}
                        >
                          Manual Override
                        </span>
                      )}
                    </div>
                  ) : (
                    <div style={{ fontSize: 12.5, color: "var(--md-on-surface-variant)", fontStyle: "italic", marginBottom: 4 }}>
                      Nomor dokumen belum di-generate
                    </div>
                  )}

                  {!doc.readiness && (
                    <div style={{ fontSize: 12, color: "var(--md-error)", marginTop: 6, display: "flex", alignItems: "flex-start", gap: 6 }}>
                      <IconAlertTriangle size={14} style={{ flexShrink: 0, marginTop: 1 }} />
                      <span>{doc.reason}</span>
                    </div>
                  )}
                  {doc.readiness && doc.status === "Belum Siap" && (
                    <div style={{ fontSize: 12, color: "var(--md-on-surface-variant)", marginTop: 6 }}>
                      Persyaratan lengkap. Silakan generate metadata untuk menyiapkan dokumen.
                    </div>
                  )}
                </div>

                <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                  {doc.readiness && doc.status === "Belum Siap" && (
                    <button
                      type="button"
                      onClick={() => handleGenerateMetadata(doc.documentType)}
                      disabled={processingDoc === doc.documentType}
                      className="reksa-btn reksa-btn-secondary"
                    >
                      {processingDoc === doc.documentType ? "Generating..." : "Generate Metadata"}
                    </button>
                  )}

                  {isBundle ? (
                    <Link
                      href={doc.canPreview ? `/dashboard/admin/dokumen-rpl/${mahasiswaId}/bundle` : "#"}
                      onClick={(e) => {
                        if (!doc.canPreview) {
                          e.preventDefault();
                          toast.warning("Bundle belum siap dipratinjau.");
                        }
                      }}
                      className={doc.canPreview ? "reksa-btn reksa-btn-primary" : "reksa-btn reksa-btn-secondary"}
                      style={{ opacity: doc.canPreview ? 1 : 0.55 }}
                    >
                      Lihat Bundle
                    </Link>
                  ) : (
                    <button
                      type="button"
                      disabled={!doc.canPreview}
                      className="reksa-btn reksa-btn-secondary"
                      onClick={() =>
                        toast.info(`Cetak individual belum tersedia untuk ${doc.label}. Gunakan Cetak Bundle PDF.`)
                      }
                    >
                      Preview Individual
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
