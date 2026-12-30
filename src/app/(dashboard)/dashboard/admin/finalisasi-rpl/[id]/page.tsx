"use client";

import { useEffect, useState, use } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { AlertNotice, PageHero } from "@/components/dashboard/UIComponents";
import { useFeedback } from "@/components/dashboard/FeedbackProvider";
import { IconCheckCircle, IconChevronLeft, IconPrinter } from "@/components/dashboard/DashboardIcons";
import Link from "next/link";

export default function FinalisasiDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const queryClient = useQueryClient();
  const { toast, confirm, prompt } = useFeedback();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [courses, setCourses] = useState<any[]>([]);

  const invalidateQueues = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: ["admin_finalisasi_rpl"] }),
      queryClient.invalidateQueries({ queryKey: ["admin_notifications"] }),
    ]);

  useEffect(() => {
    fetchData();
  }, [id]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const res = await fetch(`/api/admin/finalisasi-rpl/${id}`);
      if (res.ok) {
        const json = await res.json();
        setData(json.data);
        setCourses(json.data.recognizedCourses || []);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const showMsg = (msg: string) => {
    toast.success(msg);
  };

  const handleSaveDraft = async () => {
    try {
      const res = await fetch(`/api/admin/finalisasi-rpl/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ recognizedCourses: courses }),
      });
      if (!res.ok) throw new Error((await res.json()).message);
      showMsg("Draf berhasil disimpan.");
      await Promise.all([fetchData(), invalidateQueues()]);
    } catch (e: any) {
      toast.error(e.message || "Gagal menyimpan draf.");
    }
  };

  const handleSend = async () => {
    const ok = await confirm({
      title: "Kirim Draf ke Mahasiswa?",
      message: "Mahasiswa akan melihat draf hasil konversi SKS ini dan dapat menyetujui atau mengajukan sanggahan.",
      confirmLabel: "Kirim",
    });
    if (!ok) return;
    try {
      const res = await fetch(`/api/admin/finalisasi-rpl/${id}/send-to-student`, { method: "POST" });
      if (!res.ok) throw new Error((await res.json()).message);
      showMsg("Berhasil dikirim ke mahasiswa.");
      await Promise.all([fetchData(), invalidateQueues()]);
    } catch (e: any) {
      toast.error(e.message || "Gagal mengirim draf.");
    }
  };

  const handleResolveSanggahan = async (action: string) => {
    const note = await prompt({
      title: action === "TERIMA_SANGGAHAN" ? "Terima Sanggahan" : "Tolak Sanggahan",
      message: "Berikan catatan balasan kepada mahasiswa (wajib diisi).",
      placeholder: "Tulis alasan atau tindak lanjut...",
      confirmLabel: "Kirim Keputusan",
    });
    if (!note) return;
    try {
      const res = await fetch(`/api/admin/finalisasi-rpl/${id}/resolve-sanggahan`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, catatanAdmin: note }),
      });
      if (!res.ok) throw new Error((await res.json()).message);
      showMsg("Sanggahan berhasil diselesaikan.");
      await Promise.all([fetchData(), invalidateQueues()]);
    } catch (e: any) {
      toast.error(e.message || "Gagal menyelesaikan sanggahan.");
    }
  };

  const handleFinalize = async () => {
    const ok = await confirm({
      title: "Kunci Final Hasil Konversi?",
      message: "Tindakan ini mengunci hasil konversi mahasiswa dan tidak dapat diubah secara langsung.",
      confirmLabel: "Kunci Final",
      tone: "warning",
    });
    if (!ok) return;
    try {
      const res = await fetch(`/api/admin/finalisasi-rpl/${id}/finalize`, { method: "POST" });
      if (!res.ok) throw new Error((await res.json()).message);
      showMsg("Hasil berhasil difinalisasi.");
      await Promise.all([fetchData(), invalidateQueues()]);
    } catch (e: any) {
      toast.error(e.message || "Gagal memfinalisasi hasil.");
    }
  };

  if (loading) {
    return (
      <div style={{ padding: 40, textAlign: "center", color: "var(--md-on-surface-variant)" }}>
        Memuat detail finalisasi...
      </div>
    );
  }
  if (!data) {
    return <AlertNotice tone="error" message="Data finalisasi tidak ditemukan." />;
  }

  const isFinal = data.statusFinalisasi === "FINAL";
  const activeSanggahan = data.sanggahans?.find((s: any) => s.status === "SUBMITTED" || s.status === "DITINDAKLANJUTI");
  const canFinalize =
    !isFinal &&
    !activeSanggahan &&
    data.mahasiswaDecisionStatus === "DITERIMA";

  return (
    <div style={{ width: "100%", paddingBottom: 40 }}>
      <PageHero
        badgeText={isFinal ? "FINAL" : "DRAFT"}
        title={`Konversi: ${data.mahasiswa.name}`}
        subtitle={`NIM / Username: ${data.mahasiswa.username}`}
        tone={isFinal ? "success" : "warning"}
        rightContent={
          <Link
            href="/dashboard/admin/finalisasi-rpl"
            className="reksa-btn reksa-btn-secondary"
            style={{ minHeight: 36, padding: "0 14px", fontSize: 12.5, display: "inline-flex", alignItems: "center", gap: 6 }}
          >
            <IconChevronLeft size={14} />
            <span>Kembali ke Daftar Finalisasi</span>
          </Link>
        }
      />

      {data.mahasiswaDecisionStatus === "SANGGAHAN_SELESAI" && !isFinal && (
        <AlertNotice
          tone="info"
          title="Menunggu Persetujuan Ulang Mahasiswa"
          message="Sanggahan telah dijawab. Tombol Finalisasi Hasil akan terbuka otomatis setelah mahasiswa meninjau rincian terbaru dan menekan Terima & Setujui Hasil."
        />
      )}

      {/* Status Summary */}
      <div
        className="md-card"
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
          gap: 16,
          marginBottom: 20,
          padding: 18,
          borderRadius: 14,
        }}
      >
        <div>
          <div style={{ fontSize: 11.5, color: "var(--md-on-surface-variant)", textTransform: "uppercase", fontWeight: 700, letterSpacing: "0.04em" }}>
            Status Respon Mahasiswa
          </div>
          <div style={{ fontSize: 15, fontWeight: 800, color: "var(--md-on-surface)", marginTop: 4 }}>
            {data.mahasiswaDecisionStatus.replace(/_/g, " ")}
          </div>
        </div>
        <div>
          <div style={{ fontSize: 11.5, color: "var(--md-on-surface-variant)", textTransform: "uppercase", fontWeight: 700, letterSpacing: "0.04em" }}>
            Status Pleno
          </div>
          <div style={{ fontSize: 15, fontWeight: 800, color: "var(--md-on-surface)", marginTop: 4 }}>
            {data.plenoStatus.replace(/_/g, " ")}
          </div>
        </div>
        <div>
          <div style={{ fontSize: 11.5, color: "var(--md-on-surface-variant)", textTransform: "uppercase", fontWeight: 700, letterSpacing: "0.04em" }}>
            Transfer SKS
          </div>
          <div style={{ fontSize: 16, fontWeight: 800, color: "var(--md-primary)", marginTop: 4, fontVariantNumeric: "tabular-nums" }}>
            {data.totalSksTransfer || 0} SKS
          </div>
        </div>
        <div>
          <div style={{ fontSize: 11.5, color: "var(--md-on-surface-variant)", textTransform: "uppercase", fontWeight: 700, letterSpacing: "0.04em" }}>
            Perolehan SKS
          </div>
          <div style={{ fontSize: 16, fontWeight: 800, color: "var(--md-on-surface)", marginTop: 4, fontVariantNumeric: "tabular-nums" }}>
            {data.totalSksPerolehan || 0} SKS
          </div>
        </div>
        <div>
          <div style={{ fontSize: 11.5, color: "var(--md-on-surface-variant)", textTransform: "uppercase", fontWeight: 700, letterSpacing: "0.04em" }}>
            Total Diakui
          </div>
          <div style={{ fontSize: 18, fontWeight: 800, color: "var(--md-success)", marginTop: 4, fontVariantNumeric: "tabular-nums" }}>
            {data.totalSksDiakui} SKS
          </div>
        </div>
      </div>

      {/* Sanggahan Panel */}
      {activeSanggahan && (
        <div
          style={{
            padding: 18,
            background: "var(--md-error-container)",
            border: "1px solid color-mix(in srgb, var(--md-error) 35%, transparent)",
            borderRadius: 14,
            marginBottom: 20,
          }}
        >
          <h3 style={{ margin: "0 0 8px 0", color: "var(--md-error)", fontSize: 15, fontWeight: 700 }}>
            Mahasiswa Mengajukan Sanggahan
          </h3>
          <p style={{ margin: "0 0 14px 0", fontSize: 13.5, color: "var(--md-on-surface)" }}>
            <strong>Catatan Mahasiswa:</strong> {activeSanggahan.catatanMahasiswa}
          </p>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <button
              type="button"
              onClick={() => handleResolveSanggahan("TERIMA_SANGGAHAN")}
              className="reksa-btn"
              style={{ background: "var(--md-success)", color: "#ffffff" }}
            >
              Terima Sanggahan
            </button>
            <button
              type="button"
              onClick={() => handleResolveSanggahan("TOLAK_SANGGAHAN")}
              className="reksa-btn"
              style={{ background: "var(--md-error)", color: "#ffffff" }}
            >
              Tolak Sanggahan
            </button>
          </div>
        </div>
      )}

      {/* Courses Editor */}
      <div className="md-card" style={{ padding: 20, marginBottom: 20, borderRadius: 14, overflow: "hidden" }}>
        <h3 style={{ fontSize: 15.5, fontWeight: 700, marginBottom: 14, color: "var(--md-on-surface)" }}>
          Daftar Mata Kuliah Diakui
        </h3>
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 760 }}>
            <thead>
              <tr style={{ background: "var(--md-surface-2)", borderBottom: "1px solid var(--md-outline-variant)", textAlign: "left" }}>
                {["Kode", "Mata Kuliah", "SKS", "Nilai", "Jenis Rekognisi", "Sumber / PT Asal"].map((h) => (
                  <th
                    key={h}
                    style={{
                      padding: "10px 12px",
                      fontSize: 11.5,
                      fontWeight: 700,
                      textTransform: "uppercase",
                      letterSpacing: "0.04em",
                      color: "var(--md-on-surface-variant)",
                    }}
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {courses.map((c, idx) => (
                <tr key={c.courseId} style={{ borderBottom: "1px solid var(--md-outline-variant)" }}>
                  <td style={{ padding: 12, fontSize: 13, fontWeight: 700, color: "var(--md-on-surface)" }}>{c.kode}</td>
                  <td style={{ padding: 12, fontSize: 13, color: "var(--md-on-surface)" }}>{c.nama}</td>
                  <td style={{ padding: 12, fontSize: 13, color: "var(--md-on-surface)", fontVariantNumeric: "tabular-nums" }}>{c.sks}</td>
                  <td style={{ padding: 12, fontSize: 13, fontWeight: 700, color: "var(--md-primary)" }}>{c.nilaiHuruf}</td>
                  <td style={{ padding: 12 }}>
                    <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                      <select
                        disabled={isFinal}
                        value={c.jenisRekognisi}
                        onChange={(e) => {
                          const newC = [...courses];
                          newC[idx].jenisRekognisi = e.target.value;
                          setCourses(newC);
                        }}
                        className="reksa-input"
                        style={{ minHeight: 34, padding: "4px 8px", fontSize: 12.5 }}
                      >
                        <option value="Perolehan SKS">Perolehan SKS</option>
                        <option value="Transfer SKS">Transfer SKS</option>
                      </select>
                      {c.needsRekognisiValidation && c.jenisRekognisi !== "Transfer SKS" && (
                        <span style={{ fontSize: 11, color: "var(--md-warning)", fontWeight: 600 }}>
                          Saran Sistem: Transfer SKS
                        </span>
                      )}
                    </div>
                  </td>
                  <td style={{ padding: 12 }}>
                    <input
                      type="text"
                      disabled={isFinal}
                      value={c.sumber || ""}
                      placeholder="Nama Institusi / Sumber"
                      onChange={(e) => {
                        const newC = [...courses];
                        newC[idx].sumber = e.target.value;
                        setCourses(newC);
                      }}
                      className="reksa-input"
                      style={{ minHeight: 34, padding: "4px 8px", fontSize: 12.5 }}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {!isFinal && (
          <div style={{ marginTop: 16, display: "flex", justifyContent: "flex-end" }}>
            <button type="button" onClick={handleSaveDraft} className="reksa-btn reksa-btn-secondary">
              Simpan Perubahan Draf
            </button>
          </div>
        )}
      </div>

      {/* Actions */}
      <div className="md-card" style={{ padding: 18, borderRadius: 14, display: "flex", gap: 10, flexWrap: "wrap" }}>
        <button
          type="button"
          onClick={handleSend}
          disabled={isFinal || Boolean(activeSanggahan)}
          className="reksa-btn reksa-btn-primary"
        >
          Kirim ke Mahasiswa
        </button>

        <button
          type="button"
          onClick={handleFinalize}
          disabled={!canFinalize}
          className="reksa-btn"
          style={{
            background: "var(--md-success)",
            color: "#ffffff",
            opacity: canFinalize ? 1 : 0.5,
          }}
        >
          <IconCheckCircle size={15} /> Finalisasi Hasil
        </button>

        <Link
          href={`/dashboard/admin/finalisasi-rpl/${id}/lampiran-konversi`}
          target="_blank"
          className="reksa-btn reksa-btn-secondary"
        >
          <IconPrinter size={15} /> Preview Lampiran Konversi
        </Link>
      </div>
    </div>
  );
}
