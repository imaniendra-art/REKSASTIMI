"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { AlertNotice, PageHero } from "@/components/dashboard/UIComponents";
import { useFeedback } from "@/components/dashboard/FeedbackProvider";

export default function MahasiswaHasilRplPage() {
  const { toast, confirm, prompt } = useFeedback();
  const queryClient = useQueryClient();

  const { data: results = [], isLoading: loading } = useQuery({
    queryKey: ["mahasiswa_hasil_rpl"],
    queryFn: async () => {
      const res = await fetch("/api/mahasiswa/hasil-rpl");
      if (!res.ok) throw new Error("Gagal mengambil draf hasil RPL.");
      const json = await res.json();
      return (json.data || []) as any[];
    },
    staleTime: 0,
    refetchOnMount: "always",
    refetchOnWindowFocus: true,
  });

  const refreshData = () => queryClient.invalidateQueries({ queryKey: ["mahasiswa_hasil_rpl"] });

  const handleTerima = async (id: string) => {
    const ok = await confirm({
      title: "Terima Hasil Konversi RPL",
      message: "Apakah Anda yakin menerima hasil konversi SKS ini secara final? Setelah diterima, Anda tidak dapat lagi mengajukan sanggahan.",
      confirmLabel: "Ya, Terima Hasil",
      cancelLabel: "Periksa Lagi",
      tone: "primary",
    });
    if (!ok) return;
    try {
      const res = await fetch(`/api/mahasiswa/hasil-rpl/${id}/terima`, { method: "POST" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message);
      toast.success("Hasil RPL berhasil diterima secara resmi.");
      await refreshData();
    } catch (e: any) {
      toast.error("Gagal: " + e.message);
    }
  };

  const handleSanggah = async (id: string) => {
    const catatan = await prompt({
      title: "Ajukan Sanggahan Hasil",
      message: "Tuliskan alasan sanggahan dan sebutkan mata kuliah mana yang ingin ditinjau kembali.",
      placeholder: "Contoh: Nilai mata kuliah Manajemen SDM mohon ditinjau ulang sesuai SK kerja...",
      confirmLabel: "Kirim Sanggahan",
      cancelLabel: "Batal",
    });
    if (!catatan) return;
    try {
      const res = await fetch(`/api/mahasiswa/hasil-rpl/${id}/sanggah`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ catatanMahasiswa: catatan }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message);
      toast.success("Sanggahan resmi berhasil diajukan.");
      await refreshData();
    } catch (e: any) {
      toast.error("Gagal: " + e.message);
    }
  };

  return (
    <div style={{ width: "100%", paddingBottom: 40 }}>
      <PageHero
        title="Draf Hasil Rekognisi SKS (RPL)"
        subtitle="Tinjau draf konversi nilai dan pengakuan SKS dari tim penilai. Anda dapat menerima hasil atau mengajukan sanggahan resmi sebelum sidang pleno institusi."
        tone="primary"
      />

      {loading ? (
        <div style={{ padding: 40, textAlign: "center", color: "var(--md-on-surface-variant)", fontSize: 13, fontWeight: 700 }}>
          Memuat draf penetapan hasil RPL...
        </div>
      ) : results.length === 0 ? (
        <div
          className="md-card"
          style={{
            borderRadius: 14,
            padding: 40,
            textAlign: "center",
            color: "var(--md-on-surface-variant)",
          }}
        >
          <h3 style={{ fontSize: 16, fontWeight: 700, color: "var(--md-on-surface)", margin: 0 }}>
            Belum Ada Hasil Konversi Tersedia
          </h3>
          <p style={{ marginTop: 6, fontSize: 13, color: "var(--md-on-surface-variant)" }}>
            Hasil asesmen sedang dalam proses evaluasi oleh tim penilai atau belum diterbitkan oleh pengelola RPL.
          </p>
        </div>
      ) : (
        results.map((r) => {
          const canDecide =
            r.statusFinalisasi !== "FINAL" &&
            (r.mahasiswaDecisionStatus === "MENUNGGU_RESPON" ||
              r.mahasiswaDecisionStatus === "SANGGAHAN_SELESAI");

          return (
            <div
              key={r._id}
              className="md-card"
              style={{
                borderRadius: 14,
                padding: 24,
                marginBottom: 20,
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 16, marginBottom: 18 }}>
                <div>
                  <h3 style={{ margin: "0 0 4px 0", fontSize: 18, fontWeight: 700, color: "var(--md-on-surface)" }}>
                    Draf Berita Acara Rekognisi Akademik
                  </h3>
                  <p style={{ margin: 0, fontSize: 13, color: "var(--md-on-surface-variant)" }}>
                    {r.periodName ? `${r.periodName} · ` : ""}
                    Status Dokumen:{" "}
                    <strong style={{ color: r.statusFinalisasi === "FINAL" ? "var(--md-primary)" : "var(--md-warning)" }}>
                      {r.statusFinalisasi}
                    </strong>
                  </p>
                </div>

                <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                  <div style={{ padding: "8px 12px", borderRadius: 10, background: "var(--md-surface-2)", border: "1px solid var(--md-outline-variant)", textAlign: "center" }}>
                    <div style={{ fontSize: 10.5, color: "var(--md-on-surface-variant)", fontWeight: 700, textTransform: "uppercase" }}>Transfer</div>
                    <div style={{ fontSize: 16, fontWeight: 800, color: "var(--md-on-surface)", fontVariantNumeric: "tabular-nums" }}>
                      {r.totalSksTransfer || 0} SKS
                    </div>
                  </div>
                  <div style={{ padding: "8px 12px", borderRadius: 10, background: "var(--md-surface-2)", border: "1px solid var(--md-outline-variant)", textAlign: "center" }}>
                    <div style={{ fontSize: 10.5, color: "var(--md-on-surface-variant)", fontWeight: 700, textTransform: "uppercase" }}>Perolehan</div>
                    <div style={{ fontSize: 16, fontWeight: 800, color: "var(--md-on-surface)", fontVariantNumeric: "tabular-nums" }}>
                      {r.totalSksPerolehan || 0} SKS
                    </div>
                  </div>
                  <div style={{ padding: "8px 14px", borderRadius: 10, background: "var(--md-primary-container)", border: "1px solid color-mix(in srgb, var(--md-primary) 28%, transparent)", textAlign: "center" }}>
                    <div style={{ fontSize: 10.5, color: "var(--md-primary)", fontWeight: 700, textTransform: "uppercase" }}>Total Diakui</div>
                    <div style={{ fontSize: 18, fontWeight: 800, color: "var(--md-primary)", fontVariantNumeric: "tabular-nums" }}>
                      {r.totalSksDiakui} SKS
                    </div>
                  </div>
                </div>
              </div>

              {r.mahasiswaDecisionStatus === "DITERIMA" && (
                <AlertNotice
                  tone="success"
                  title="Hasil Konversi Telah Anda Terima"
                  message="Anda telah menyetujui hasil rekognisi ini secara resmi. Silakan cetak Surat Pernyataan Hasil RPL di bawah sebagai arsip."
                />
              )}

              {r.sanggahanAktif && (
                <AlertNotice
                  tone="warning"
                  title="Sanggahan Sedang Ditinjau Tim Akademik"
                  message={
                    <span>
                      <strong>Catatan Anda:</strong> {r.sanggahanAktif.catatanMahasiswa}
                    </span>
                  }
                />
              )}

              {r.mahasiswaDecisionStatus === "SANGGAHAN_SELESAI" && r.sanggahanTerakhir && (
                <AlertNotice
                  tone={r.sanggahanTerakhir.status === "DITOLAK" ? "error" : "info"}
                  title={
                    r.sanggahanTerakhir.status === "DITOLAK"
                      ? "Sanggahan Ditolak — Mohon Tinjau & Konfirmasi"
                      : "Sanggahan Diterima — Mohon Tinjau & Konfirmasi"
                  }
                  message={
                    <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                      <span>
                        <strong>Balasan Admin:</strong> {r.sanggahanTerakhir.catatanAdmin || "-"}
                      </span>
                      <span style={{ fontSize: 12, opacity: 0.85 }}>
                        <strong>Catatan Anda sebelumnya:</strong> {r.sanggahanTerakhir.catatanMahasiswa || "-"}
                      </span>
                    </div>
                  }
                />
              )}

              <div style={{ overflowX: "auto" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 600 }}>
                  <thead>
                    <tr style={{ background: "var(--md-surface-2)", textAlign: "left", fontSize: 12, color: "var(--md-on-surface-variant)", borderBottom: "1px solid var(--md-outline-variant)" }}>
                      <th style={{ padding: 12, fontWeight: 700 }}>Kode</th>
                      <th style={{ padding: 12, fontWeight: 700 }}>Nama Mata Kuliah</th>
                      <th style={{ padding: 12, fontWeight: 700, textAlign: "center" }}>SKS</th>
                      <th style={{ padding: 12, fontWeight: 700, textAlign: "center" }}>Nilai Konversi</th>
                      <th style={{ padding: 12, fontWeight: 700 }}>Jenis Pengakuan</th>
                    </tr>
                  </thead>
                  <tbody>
                    {r.recognizedCourses.map((c: any) => (
                      <tr key={c.courseId} style={{ borderBottom: "1px solid var(--md-outline-variant)" }}>
                        <td style={{ padding: 12, fontSize: 13, fontWeight: 700, fontVariantNumeric: "tabular-nums" }}>{c.kode}</td>
                        <td style={{ padding: 12, fontSize: 13, fontWeight: 600, color: "var(--md-on-surface)" }}>{c.nama}</td>
                        <td style={{ padding: 12, fontSize: 13, textAlign: "center", fontWeight: 700 }}>{c.sks}</td>
                        <td style={{ padding: 12, fontSize: 14, textAlign: "center", fontWeight: 700, color: "var(--md-primary)" }}>{c.nilaiHuruf}</td>
                        <td style={{ padding: 12, fontSize: 13, color: "var(--md-on-surface-variant)" }}>{c.jenisRekognisi}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div style={{ marginTop: 22, display: "flex", gap: 10, flexWrap: "wrap", borderTop: "1px solid var(--md-outline-variant)", paddingTop: 18 }}>
                {canDecide && (
                  <>
                    <button
                      type="button"
                      onClick={() => handleTerima(r._id)}
                      className="reksa-btn"
                      style={{ background: "var(--md-success)", color: "#ffffff" }}
                    >
                      ✓ Terima & Setujui Hasil Konversi
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSanggah(r._id)}
                      className="reksa-btn reksa-btn-danger"
                    >
                      ✕ Ajukan Sanggahan Resmi
                    </button>
                  </>
                )}

                {r.mahasiswaDecisionStatus === "DITERIMA" && (
                  <Link
                    href={`/mahasiswa/cetak-sanggahan?id=${r._id}`}
                    target="_blank"
                    className="reksa-btn reksa-btn-primary"
                  >
                    Cetak Surat Pernyataan Rekognisi →
                  </Link>
                )}
              </div>
            </div>
          );
        })
      )}
    </div>
  );
}
