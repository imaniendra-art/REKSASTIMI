"use client";

import React from "react";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { AlertNotice, PageHero } from "@/components/dashboard/UIComponents";
import Link from "next/link";

export default function F03ListPage() {
  const router = useRouter();
  const {
    data = [],
    isLoading: loading,
    isError,
  } = useQuery({
    queryKey: ["mahasiswa_f03"],
    queryFn: async () => {
      const res = await fetch("/api/mahasiswa/f03");
      if (!res.ok) throw new Error("Gagal mengambil data klaster portofolio.");
      const json = await res.json();
      return (json.data || []) as any[];
    },
  });
  const error = isError ? "Gagal mengambil data klaster portofolio." : "";
  const allF03Submitted = data.length > 0 && data.every((k) => Boolean(k.isSubmitted));
  const totalRevisions = data.reduce((sum, k) => sum + Number(k.revisionCount || 0), 0);
  const allAssessmentsDone = data.length > 0 && data.every((k) => Boolean(k.assessmentCompleted));

  return (
    <div style={{ width: "100%", paddingBottom: 40 }}>

      <PageHero
        tone="secondary"
        title="Portofolio Capaian Pembelajaran (F-03)"
        subtitle="Lengkapi evaluasi diri, tingkat penguasaan kompetensi, dan lampiran bukti portofolio (VATM) untuk setiap mata kuliah yang Anda klaim pada Form F-02."
      />

      {!loading && totalRevisions > 0 && (
        <div style={{ marginTop: 20 }}>
          <AlertNotice
            tone="error"
            title={`Perlu Perbaikan Bukti Portofolio (${totalRevisions} Mata Kuliah)`}
            message={
              <span>
                Tim Penilai mengembalikan beberapa link bukti portofolio karena tidak dapat dibuka atau belum sesuai.
                Silakan buka klaster bertanda <strong>Perlu Perbaikan</strong> di bawah, perbarui link (pastikan akses Google Drive diset ke{" "}
                <strong>Siapa saja yang memiliki link — Pelihat</strong>), lalu simpan ulang Form F-03.
              </span>
            }
          />
        </div>
      )}

      {!loading && allF03Submitted && totalRevisions === 0 && (
        <div style={{ marginTop: 20 }}>
          <AlertNotice
            tone="success"
            title="Seluruh Portofolio Form F-03 Telah Lengkap & Terkirim"
            message={
              <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
                <span>
                  Seluruh <strong>{data.length} klaster</strong> telah terkirim dan saat ini menunggu proses penugasan
                  / penilaian oleh Tim Penilai RPL. Anda tidak perlu melakukan tindakan apa pun saat ini.
                </span>
                <Link href="/dashboard/mahasiswa" className="reksa-btn reksa-btn-secondary" style={{ whiteSpace: "nowrap" }}>
                  Kembali ke Dashboard
                </Link>
              </div>
            }
          />
        </div>
      )}

      {!loading && !allF03Submitted && !allAssessmentsDone && (
        <div style={{ marginTop: 20 }}>
          <AlertNotice
            tone="info"
            title="Saran Peningkatan Nilai & Poin Pengakuan SKS"
            message={
              <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
                <span>
                  Form F-03 sudah terbuka untuk Anda isi sekarang. Namun, Anda sangat disarankan mengikuti{" "}
                  <strong>Test Kompetensi RPL (LMS)</strong> untuk belajar ulang, menguji kemampuan, dan memperoleh
                  sertifikat kompetensi sebagai bukti pendukung serta poin pertimbangan tambahan bagi tim penilai pada
                  Form F-03.
                </span>
                <Link href="/dashboard/mahasiswa/asesmen" className="reksa-btn reksa-btn-secondary" style={{ whiteSpace: "nowrap" }}>
                  Ikuti Test Kompetensi RPL →
                </Link>
              </div>
            }
          />
        </div>
      )}

      <div
        style={{
          borderRadius: 12,
          background: "var(--md-surface-1)",
          border: "1px solid var(--md-outline-variant)",
          padding: "24px 28px",
          marginTop: 16,
          boxShadow: "0 2px 10px rgba(0,0,0,0.02)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 12, marginBottom: 20 }}>
          <div>
            <h2 style={{ fontSize: 16, fontWeight: 700, color: "var(--md-on-surface)" }}>
              Daftar Klaster Evaluasi Portofolio
            </h2>
            <p style={{ fontSize: 12, color: "var(--md-on-surface-variant)", marginTop: 2 }}>
              Klaster otomatis tersedia sesuai pilihan mata kuliah pada Form F-02 Anda.
            </p>
          </div>
          <span style={{ fontSize: 12, fontWeight: 700, color: "var(--md-secondary)" }}>
            {data.length} Klaster Portofolio
          </span>
        </div>

        {loading ? (
          <div style={{ padding: 40, textAlign: "center", color: "var(--md-on-surface-variant)", fontSize: 13, fontWeight: 700 }}>
            Memuat daftar portofolio F03...
          </div>
        ) : error ? (
          <div style={{ padding: 20, textAlign: "center", color: "var(--md-error)", background: "var(--md-error-container)", borderRadius: 12 }}>
            {error}
          </div>
        ) : data.length === 0 ? (
          <div
            style={{
              padding: 40,
              textAlign: "center",
              background: "var(--md-surface-2)",
              borderRadius: 12,
              border: "1px dashed var(--md-outline-variant)",
            }}
          >
            <h3 style={{ fontSize: 16, fontWeight: 700, color: "var(--md-on-surface)" }}>
              Belum Ada Klaster Portofolio F03
            </h3>
            <p style={{ marginTop: 6, fontSize: 13, color: "var(--md-on-surface-variant)", maxWidth: 440, margin: "6px auto 16px" }}>
              Anda harus memilih mata kuliah pada Formulir F02 terlebih dahulu agar klaster dapat dibuat.
            </p>
            <Link
              href="/dashboard/mahasiswa/f02"
              style={{
                display: "inline-block",
                background: "var(--md-primary)",
                color: "var(--md-on-primary)",
                padding: "10px 20px",
                borderRadius: 10,
                fontSize: 13,
                fontWeight: 700,
                textDecoration: "none",
              }}
            >
              Isi Form F02 Sekarang &rarr;
            </Link>
          </div>
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: 16 }}>
            {data.map((k: any) => {
              const progress = Math.round((k.completedEntries / k.totalEntries) * 100);

              return (
                <div
                  key={k.klasterId}
                  style={{
                    border: "1px solid var(--md-outline-variant)",
                    borderRadius: 12,
                    padding: 20,
                    background: k.canAccess ? "var(--md-surface-1)" : "var(--md-surface-2)",
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "space-between",
                    opacity: k.canAccess ? 1 : 0.65,
                    boxShadow: "0 2px 8px rgba(0,0,0,0.02)",
                  }}
                >
                  <div>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
                      <span
                        style={{
                          fontSize: 12,
                          fontWeight: 700,
                          padding: "3px 8px",
                          borderRadius: 6,
                          background: k.canAccess
                            ? (k.revisionCount || 0) > 0
                              ? "var(--md-error-container)"
                              : k.isSubmitted
                              ? "var(--md-success-container)"
                              : "var(--md-primary-container)"
                            : "var(--md-surface-2)",
                          color: k.canAccess
                            ? (k.revisionCount || 0) > 0
                              ? "var(--md-error)"
                              : k.isSubmitted
                              ? "var(--md-success)"
                              : "var(--md-primary)"
                            : "var(--md-on-surface-variant)",
                          textTransform: "uppercase",
                          letterSpacing: "0.04em",
                        }}
                      >
                        {k.canAccess
                          ? (k.revisionCount || 0) > 0
                            ? `Perlu Perbaikan (${k.revisionCount})`
                            : k.isSubmitted
                            ? "✓ Terkirim"
                            : "Terbuka"
                          : "Terkunci"}
                      </span>
                      <span style={{ fontSize: 12, fontWeight: 600, color: "var(--md-on-surface-variant)" }}>
                        {k.completedEntries} / {k.totalEntries} Mata Kuliah
                      </span>
                    </div>

                    <h3 style={{ fontSize: 16, fontWeight: 700, color: "var(--md-on-surface)", marginBottom: 12, lineHeight: 1.35 }}>
                      {k.klasterName}
                    </h3>

                    {k.canAccess && (
                      <div style={{ width: "100%", background: "var(--md-surface-2)", height: 6, borderRadius: 3, marginBottom: 16, overflow: "hidden" }}>
                        <div
                          style={{
                            width: `${progress}%`,
                            background: k.isSubmitted ? "var(--md-success)" : "var(--md-primary)",
                            height: "100%",
                            borderRadius: 3,
                            transition: "width 0.3s ease",
                          }}
                        />
                      </div>
                    )}
                  </div>

                  <div style={{ marginTop: 6, display: "flex", flexDirection: "column", gap: 8 }}>
                    <button
                      onClick={() => router.push(`/dashboard/mahasiswa/f03/${k.klasterId}`)}
                      style={{
                        width: "100%",
                        padding: "10px",
                        borderRadius: 10,
                        fontSize: 13,
                        fontWeight: 700,
                        textAlign: "center",
                        background: "var(--md-primary)",
                        color: "var(--md-on-primary)",
                        border: "none",
                        cursor: "pointer",
                        transition: "all 0.18s ease",
                      }}
                    >
                      {k.isSubmitted ? "Lihat / Perbarui Portofolio" : "Isi Portofolio F03 →"}
                    </button>
                    {!k.assessmentCompleted && (
                      <Link
                        href={`/dashboard/mahasiswa/asesmen/${k.klasterId}`}
                        style={{
                          width: "100%",
                          padding: "8px 10px",
                          borderRadius: 10,
                          fontSize: 12.5,
                          fontWeight: 700,
                          textAlign: "center",
                          background: "var(--md-surface-2)",
                          color: "var(--md-primary)",
                          border: "1px solid var(--md-outline-variant)",
                          textDecoration: "none",
                          display: "block",
                        }}
                      >
                        Ikuti Test Kompetensi LMS (+Poin F03)
                      </Link>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
