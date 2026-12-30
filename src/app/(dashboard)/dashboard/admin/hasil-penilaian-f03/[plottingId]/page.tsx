"use client";

import React, { useState, useEffect, useTransition } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useParams } from "next/navigation";
import Link from "next/link";
import { AlertNotice, PageHero } from "@/components/dashboard/UIComponents";
import { useFeedback } from "@/components/dashboard/FeedbackProvider";
import { IconAlertTriangle, IconCheckCircle, IconChevronLeft, IconFileText } from "@/components/dashboard/DashboardIcons";
import { switchToPenilaiAction } from "../actions";

export default function AdminDetailHasilPenilaianPage() {
  const { plottingId } = useParams();
  const queryClient = useQueryClient();
  const { toast } = useFeedback();

  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [isSwitching, startSwitch] = useTransition();
  const [catatanAdmin, setCatatanAdmin] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  const handleEnterAsPenilai = () => {
    if (!plottingId) return;
    startSwitch(async () => {
      const res = await switchToPenilaiAction(String(plottingId));
      if (res?.error) {
        toast.error(res.error);
      }
    });
  };

  useEffect(() => {
    fetchData();
  }, [plottingId]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const res = await fetch(`/api/admin/hasil-penilaian-f03/${plottingId}`);
      if (res.ok) {
        const json = await res.json();
        setData(json.data);
        if (json.data?.konfirmasi?.catatanAdmin) {
          setCatatanAdmin(json.data.konfirmasi.catatanAdmin);
        }
      } else {
        setErrorMsg("Gagal memuat data detail.");
      }
    } catch (error) {
      console.error("Error:", error);
      setErrorMsg("Terjadi kesalahan sistem saat memuat data.");
    } finally {
      setLoading(false);
    }
  };

  const handleAction = async (action: "konfirmasi" | "kembalikan") => {
    setErrorMsg("");
    setSuccessMsg("");
    setSubmitting(true);
    try {
      const res = await fetch(`/api/admin/hasil-penilaian-f03/${plottingId}/konfirmasi`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, catatanAdmin }),
      });
      const json = await res.json();

      if (!res.ok) {
        const msg = json.message || "Gagal memproses permintaan.";
        setErrorMsg(msg);
        toast.error(msg);
      } else {
        setSuccessMsg(json.message);
        toast.success(json.message);
        await Promise.all([
          fetchData(),
          queryClient.invalidateQueries({ queryKey: ["admin_hasil_penilaian_f03"] }),
          queryClient.invalidateQueries({ queryKey: ["admin_notifications"] }),
        ]);
      }
    } catch (error) {
      console.error("Error:", error);
      setErrorMsg("Terjadi kesalahan saat menyimpan konfirmasi.");
      toast.error("Terjadi kesalahan saat menyimpan konfirmasi.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div style={{ padding: 48, textAlign: "center", color: "var(--md-on-surface-variant)" }}>
        Memuat detail hasil penilaian...
      </div>
    );
  }

  if (!data) {
    return (
      <div>
        <AlertNotice tone="error" message="Data tidak ditemukan. Silakan kembali ke halaman sebelumnya." />
        <Link href="/dashboard/admin/hasil-penilaian-f03" className="reksa-btn reksa-btn-secondary">
          <IconChevronLeft size={14} /> Kembali ke Daftar
        </Link>
      </div>
    );
  }

  const { student, klaster, penilai, progress, konfirmasi, courses, plotting } = data;
  const isLengkap = progress.totalSudahDinilai === progress.totalMatkul && progress.totalMatkul > 0;
  const isDikonfirmasi = konfirmasi?.status === "Dikonfirmasi";

  return (
    <div style={{ width: "100%", paddingBottom: 48 }}>
      <PageHero
        badgeText={isDikonfirmasi ? "Telah Dikonfirmasi" : konfirmasi?.status === "Dikembalikan" ? "Dikembalikan ke Penilai" : "Menunggu Konfirmasi"}
        title="Detail Hasil Penilaian F03"
        subtitle="Review hasil evaluasi VATM dan nilai huruf yang telah diinput oleh penilai."
        tone={isDikonfirmasi ? "success" : konfirmasi?.status === "Dikembalikan" ? "danger" : "primary"}
        rightContent={
          <Link href="/dashboard/admin/hasil-penilaian-f03" className="reksa-btn reksa-btn-secondary">
            <IconChevronLeft size={15} />
            <span>Kembali ke Daftar Hasil F03</span>
          </Link>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5" style={{ marginBottom: 24 }}>
        <div className="lg:col-span-2" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          {/* Info Card */}
          <div className="md-card" style={{ padding: 20, borderRadius: 14, display: "flex", flexWrap: "wrap", gap: 20, justifyContent: "space-between" }}>
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div>
                <p style={{ fontSize: 11, fontWeight: 700, color: "var(--md-on-surface-variant)", textTransform: "uppercase", letterSpacing: "0.04em", margin: "0 0 3px 0" }}>
                  Calon Asesi / Mahasiswa
                </p>
                <p style={{ fontWeight: 700, fontSize: 16, color: "var(--md-on-surface)", margin: 0 }}>{student.name}</p>
                <p style={{ fontSize: 13, color: "var(--md-on-surface-variant)", margin: "2px 0 0 0" }}>
                  {student.username} · {student.concentration}
                </p>
              </div>
              <div>
                <p style={{ fontSize: 11, fontWeight: 700, color: "var(--md-on-surface-variant)", textTransform: "uppercase", letterSpacing: "0.04em", margin: "0 0 3px 0" }}>
                  Klaster Kompetensi
                </p>
                <p style={{ fontWeight: 600, fontSize: 13.5, color: "var(--md-on-surface)", margin: 0 }}>{klaster.name}</p>
              </div>
            </div>
            <div>
              <p style={{ fontSize: 11, fontWeight: 700, color: "var(--md-on-surface-variant)", textTransform: "uppercase", letterSpacing: "0.04em", margin: "0 0 6px 0" }}>
                Ditugaskan Kepada Penilai
              </p>
              <p
                style={{
                  fontWeight: 700,
                  fontSize: 13.5,
                  color: "var(--md-on-primary-container)",
                  background: "var(--md-primary-container)",
                  padding: "6px 12px",
                  borderRadius: 8,
                  display: "inline-block",
                  margin: 0,
                }}
              >
                {penilai.name}
              </p>
              <p style={{ fontSize: 12, color: "var(--md-on-surface-variant)", margin: "8px 0 0 0" }}>
                Sejak {new Date(plotting.assignedAt).toLocaleDateString("id-ID")}
              </p>
              <button
                type="button"
                onClick={handleEnterAsPenilai}
                disabled={isSwitching}
                className="reksa-btn reksa-btn-secondary"
                style={{ minHeight: 34, padding: "0 12px", fontSize: 12, marginTop: 10 }}
              >
                {isSwitching
                  ? "Masuk ke akun penilai..."
                  : isDikonfirmasi
                  ? "Perbaiki sebagai Penilai"
                  : "Masuk sebagai Penilai"}
              </button>
            </div>
          </div>

          {/* Progress Card */}
          <div className="md-card" style={{ padding: 20, borderRadius: 14 }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
              <h3 style={{ fontWeight: 700, fontSize: 15, color: "var(--md-on-surface)", margin: 0 }}>Progress Penilaian</h3>
              <span
                style={{
                  padding: "3px 9px",
                  borderRadius: 6,
                  fontSize: 11,
                  fontWeight: 700,
                  background: isLengkap ? "var(--md-success-container)" : "var(--md-warning-container)",
                  color: isLengkap ? "var(--md-success)" : "var(--md-warning)",
                }}
              >
                {isLengkap ? "LENGKAP" : "BELUM LENGKAP"}
              </span>
            </div>

            <div style={{ width: "100%", height: 10, background: "var(--md-surface-2)", borderRadius: 999, overflow: "hidden", marginBottom: 10 }}>
              <div
                style={{
                  height: "100%",
                  width: `${progress.percentage}%`,
                  background: isLengkap ? "var(--md-success)" : "var(--md-primary)",
                }}
              />
            </div>

            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13 }}>
              <span style={{ color: "var(--md-on-surface-variant)" }}>
                <strong style={{ color: "var(--md-on-surface)" }}>{progress.totalSudahDinilai}</strong> dari {progress.totalMatkul} Mata Kuliah telah dinilai.
              </span>
              <strong style={{ color: "var(--md-on-surface)", fontVariantNumeric: "tabular-nums" }}>{progress.percentage}%</strong>
            </div>
          </div>
        </div>

        {/* Panel Konfirmasi */}
        <div>
          <div className="md-card" style={{ padding: 20, borderRadius: 14, position: "sticky", top: 80 }}>
            <h3
              style={{
                fontWeight: 700,
                fontSize: 15,
                color: "var(--md-on-surface)",
                margin: "0 0 14px 0",
                paddingBottom: 10,
                borderBottom: "1px solid var(--md-outline-variant)",
                display: "flex",
                alignItems: "center",
                gap: 8,
              }}
            >
              <IconCheckCircle size={17} style={{ color: "var(--md-success)" }} />
              Konfirmasi Hasil
            </h3>

            {errorMsg && <AlertNotice tone="error" message={errorMsg} />}
            {successMsg && <AlertNotice tone="success" message={successMsg} />}

            {!isLengkap && !isDikonfirmasi && (
              <div
                style={{
                  background: "var(--md-warning-container)",
                  color: "var(--md-warning)",
                  fontSize: 12.5,
                  padding: 12,
                  borderRadius: 10,
                  marginBottom: 14,
                  display: "flex",
                  gap: 8,
                  alignItems: "flex-start",
                }}
              >
                <IconAlertTriangle size={15} style={{ flexShrink: 0, marginTop: 1 }} />
                <span>Penilaian belum lengkap. Seluruh mata kuliah harus diberi nilai sebelum dapat dikonfirmasi.</span>
              </div>
            )}

            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div>
                <label style={{ display: "block", fontSize: 12.5, fontWeight: 600, color: "var(--md-on-surface-variant)", marginBottom: 6 }}>
                  Catatan Admin (Opsional)
                </label>
                <textarea
                  className="reksa-input"
                  style={{ minHeight: 96, resize: "vertical" }}
                  placeholder="Tambahkan catatan jika diperlukan..."
                  value={catatanAdmin}
                  onChange={(e) => setCatatanAdmin(e.target.value)}
                  disabled={isDikonfirmasi || submitting}
                />
              </div>

              {!isDikonfirmasi ? (
                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  <button
                    type="button"
                    onClick={() => handleAction("konfirmasi")}
                    disabled={!isLengkap || submitting}
                    className="reksa-btn"
                    style={{
                      width: "100%",
                      background: "var(--md-success)",
                      color: "#ffffff",
                      opacity: !isLengkap || submitting ? 0.5 : 1,
                    }}
                  >
                    {submitting ? "Memproses..." : "Konfirmasi Hasil"}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAction("kembalikan")}
                    disabled={submitting}
                    className="reksa-btn reksa-btn-danger"
                    style={{ width: "100%" }}
                  >
                    Kembalikan ke Penilai
                  </button>
                </div>
              ) : (
                <div style={{ background: "var(--md-surface-2)", padding: 14, borderRadius: 10, border: "1px solid var(--md-outline-variant)" }}>
                  <p style={{ fontSize: 12, fontWeight: 600, color: "var(--md-on-surface-variant)", margin: "0 0 6px 0" }}>
                    Telah Dikonfirmasi Oleh
                  </p>
                  <p style={{ fontSize: 13.5, fontWeight: 700, color: "var(--md-on-surface)", margin: 0, display: "flex", alignItems: "center", gap: 8 }}>
                    <span
                      style={{
                        width: 26,
                        height: 26,
                        borderRadius: 8,
                        background: "var(--md-primary-container)",
                        color: "var(--md-on-primary-container)",
                        display: "inline-flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontSize: 12,
                      }}
                    >
                      {konfirmasi.confirmedByName.charAt(0)}
                    </span>
                    {konfirmasi.confirmedByName}
                  </p>
                  <p style={{ fontSize: 11.5, color: "var(--md-on-surface-variant)", margin: "8px 0 0 0" }}>
                    Pada: {new Date(konfirmasi.confirmedAt).toLocaleString("id-ID")}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Rincian Evaluasi */}
      <h2
        style={{
          fontSize: 16,
          fontWeight: 700,
          color: "var(--md-on-surface)",
          margin: "0 0 14px 0",
          paddingBottom: 8,
          borderBottom: "1px solid var(--md-outline-variant)",
        }}
      >
        Rincian Evaluasi per Mata Kuliah
      </h2>

      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        {courses.map((course: any, idx: number) => {
          const hasVatm = course.statusValidasi && course.statusValidasi.length > 0;
          const hasNilai = Boolean(course.nilaiHuruf);
          const isAssessed = hasVatm && hasNilai;

          return (
            <div key={idx} className="md-card flex flex-col md:flex-row" style={{ borderRadius: 14, overflow: "hidden" }}>
              {/* Course Info */}
              <div
                className="w-full md:w-1/3"
                style={{
                  background: "var(--md-surface-2)",
                  padding: 18,
                  borderRight: "1px solid var(--md-outline-variant)",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
                  <span
                    style={{
                      background: "var(--md-surface-1)",
                      border: "1px solid var(--md-outline-variant)",
                      color: "var(--md-on-surface)",
                      fontSize: 11.5,
                      fontWeight: 700,
                      padding: "2px 8px",
                      borderRadius: 6,
                    }}
                  >
                    {course.kode}
                  </span>
                  <span style={{ fontSize: 12, color: "var(--md-on-surface-variant)", fontWeight: 500 }}>
                    {course.sks} SKS
                  </span>
                </div>
                <h4 style={{ fontWeight: 700, fontSize: 14.5, color: "var(--md-on-surface)", margin: "0 0 10px 0" }}>
                  {course.nama}
                </h4>
                <div style={{ fontSize: 12, color: "var(--md-on-surface-variant)", display: "flex", flexDirection: "column", gap: 8 }}>
                  <div>
                    <strong style={{ color: "var(--md-on-surface)" }}>Deskripsi:</strong>
                    <br />
                    {course.deskripsiMatkul}
                  </div>
                  <div>
                    <strong style={{ color: "var(--md-on-surface)" }}>CPL / CPMK:</strong>
                    <div style={{ whiteSpace: "pre-wrap", marginTop: 2 }}>{course.cplCpmk}</div>
                  </div>
                </div>
              </div>

              {/* Assessment Info */}
              <div className="w-full md:w-2/3" style={{ padding: 18, display: "flex", flexDirection: "column", gap: 12 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <h5 style={{ fontWeight: 700, fontSize: 12, textTransform: "uppercase", letterSpacing: "0.04em", color: "var(--md-on-surface-variant)", margin: 0 }}>
                    Hasil Validasi Penilai
                  </h5>
                  <span
                    style={{
                      padding: "3px 9px",
                      borderRadius: 6,
                      fontSize: 10.5,
                      fontWeight: 700,
                      textTransform: "uppercase",
                      background: isAssessed
                        ? "var(--md-success-container)"
                        : hasVatm || course.catatanPenilai
                        ? "var(--md-warning-container)"
                        : "var(--md-surface-2)",
                      color: isAssessed
                        ? "var(--md-success)"
                        : hasVatm || course.catatanPenilai
                        ? "var(--md-warning)"
                        : "var(--md-on-surface-variant)",
                    }}
                  >
                    {course.status}
                  </span>
                </div>

                {/* Claim & Proof */}
                <div
                  className="flex flex-col md:flex-row gap-4"
                  style={{
                    background: "var(--md-surface-2)",
                    padding: 14,
                    borderRadius: 10,
                    border: "1px solid var(--md-outline-variant)",
                  }}
                >
                  <div style={{ flex: 1 }}>
                    <p style={{ fontSize: 11.5, color: "var(--md-on-surface-variant)", margin: "0 0 3px 0" }}>
                      Klaim Kemampuan (Isian Mahasiswa):
                    </p>
                    <p style={{ fontWeight: 600, fontSize: 13.5, color: "var(--md-on-surface)", margin: 0, textTransform: "capitalize" }}>
                      {course.tingkatKemampuan || "-"}
                    </p>
                  </div>
                  <div style={{ flex: 1 }}>
                    <p style={{ fontSize: 11.5, color: "var(--md-on-surface-variant)", margin: "0 0 5px 0" }}>
                      Bukti Portofolio (VATM):
                    </p>
                    {course.buktiFileUrl ? (
                      <a
                        href={course.buktiFileUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="reksa-btn reksa-btn-secondary"
                        style={{ minHeight: 32, padding: "0 11px", fontSize: 12 }}
                      >
                        <IconFileText size={14} /> Lihat Dokumen Bukti
                      </a>
                    ) : (
                      <span style={{ fontSize: 13, color: "var(--md-on-surface-variant)", fontStyle: "italic" }}>
                        Tidak ada file
                      </span>
                    )}
                  </div>
                </div>

                {/* VATM & Nilai */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div style={{ border: "1px solid var(--md-outline-variant)", padding: 14, borderRadius: 10 }}>
                    <p style={{ fontSize: 11, color: "var(--md-on-surface-variant)", fontWeight: 600, textTransform: "uppercase", margin: "0 0 8px 0" }}>
                      Validasi VATM
                    </p>
                    <div style={{ display: "flex", gap: 8 }}>
                      {["V", "A", "T", "M"].map((letter) => {
                        const isChecked = course.statusValidasi?.includes(letter);
                        return (
                          <div
                            key={letter}
                            style={{
                              width: 38,
                              height: 38,
                              borderRadius: 8,
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              fontWeight: 700,
                              fontSize: 13,
                              background: isChecked ? "var(--md-primary)" : "var(--md-surface-2)",
                              color: isChecked ? "var(--md-on-primary)" : "var(--md-on-surface-variant)",
                              border: `1px solid ${isChecked ? "var(--md-primary)" : "var(--md-outline-variant)"}`,
                            }}
                          >
                            {letter}
                          </div>
                        );
                      })}
                    </div>
                    {!hasVatm && (
                      <p style={{ fontSize: 12, color: "var(--md-warning)", marginTop: 8, marginBottom: 0, display: "flex", alignItems: "center", gap: 5 }}>
                        <IconAlertTriangle size={13} /> Penilai belum melakukan validasi VATM
                      </p>
                    )}
                  </div>

                  <div
                    style={{
                      border: "1px solid var(--md-outline-variant)",
                      padding: 14,
                      borderRadius: 10,
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      justifyContent: "center",
                      textAlign: "center",
                    }}
                  >
                    <p style={{ fontSize: 11, color: "var(--md-on-surface-variant)", fontWeight: 600, textTransform: "uppercase", margin: "0 0 8px 0" }}>
                      Nilai Huruf
                    </p>
                    {course.nilaiHuruf ? (
                      <div
                        style={{
                          width: 52,
                          height: 52,
                          borderRadius: 12,
                          background: "var(--md-primary-container)",
                          color: "var(--md-on-primary-container)",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          fontSize: 22,
                          fontWeight: 800,
                        }}
                      >
                        {course.nilaiHuruf}
                      </div>
                    ) : (
                      <div
                        style={{
                          width: 52,
                          height: 52,
                          borderRadius: 12,
                          background: "var(--md-surface-2)",
                          border: "1px dashed var(--md-outline)",
                          color: "var(--md-on-surface-variant)",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          fontSize: 18,
                          fontWeight: 700,
                        }}
                      >
                        ?
                      </div>
                    )}
                  </div>
                </div>

                {/* Catatan */}
                <div
                  style={{
                    border: "1px solid var(--md-outline-variant)",
                    padding: 14,
                    borderRadius: 10,
                    background: "var(--md-surface-2)",
                  }}
                >
                  <p style={{ fontSize: 11, color: "var(--md-on-surface-variant)", fontWeight: 600, textTransform: "uppercase", margin: "0 0 4px 0" }}>
                    Catatan / Justifikasi Penilai
                  </p>
                  <p style={{ fontSize: 13, color: "var(--md-on-surface)", fontStyle: "italic", margin: 0 }}>
                    {course.catatanPenilai ? `"${course.catatanPenilai}"` : <span style={{ color: "var(--md-on-surface-variant)" }}>Belum ada catatan dari penilai.</span>}
                  </p>
                  {(course.tanggalPenilaian || course.lokasiPenilaian) && (
                    <div
                      style={{
                        marginTop: 10,
                        paddingTop: 10,
                        borderTop: "1px solid var(--md-outline-variant)",
                        display: "flex",
                        flexWrap: "wrap",
                        gap: 14,
                        fontSize: 12,
                        color: "var(--md-on-surface-variant)",
                      }}
                    >
                      {course.tanggalPenilaian && (
                        <div>
                          <strong>Tgl:</strong> {new Date(course.tanggalPenilaian).toLocaleDateString("id-ID")} {course.waktuPenilaian}
                        </div>
                      )}
                      {course.lokasiPenilaian && <div><strong>Lokasi:</strong> {course.lokasiPenilaian}</div>}
                      {course.penilai1 && (
                        <div>
                          <strong>Penilai:</strong> {course.penilai1} {course.penilai2 ? `& ${course.penilai2}` : ""}
                        </div>
                      )}
                    </div>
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
