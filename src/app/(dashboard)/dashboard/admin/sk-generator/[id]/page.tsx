"use client";

import { useEffect, useState, use } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { AlertNotice, PageHero } from "@/components/dashboard/UIComponents";
import { useFeedback } from "@/components/dashboard/FeedbackProvider";
import { IconChevronLeft, IconPrinter } from "@/components/dashboard/DashboardIcons";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { SK_LABELS, SkType } from "@/lib/rpl-sk";
import { SkLampiranManager } from "@/components/dashboard/SkLampiranManager";

export default function SkGeneratorDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { id } = use(params);
  const { toast, confirm } = useFeedback();

  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const [title, setTitle] = useState("");
  const [skNumber, setSkNumber] = useState("");
  const [menimbang, setMenimbang] = useState("");
  const [mengingat, setMengingat] = useState("");
  const [menetapkan, setMenetapkan] = useState("");
  const [effectiveDate, setEffectiveDate] = useState("");
  const [signerTitle, setSignerTitle] = useState("Ketua STIMI YAPMI Makassar");
  const [signerName, setSignerName] = useState("");
  const [signerNidn, setSignerNidn] = useState("");

  const fetchData = async () => {
    try {
      setLoading(true);
      const res = await fetch(`/api/admin/sk-generator/${id}`);
      if (!res.ok) throw new Error("Gagal mengambil data SK");
      const json = await res.json();
      setData(json.data);

      const sk = json.data.sk;
      setTitle(sk.title || "");
      setSkNumber(sk.skNumber || "");
      setMenimbang((sk.konsideranMenimbang || []).join("\n"));
      setMengingat((sk.dasarHukum || []).join("\n"));
      setMenetapkan((sk.diktumMenetapkan || []).join("\n"));
      setEffectiveDate(sk.effectiveDate ? new Date(sk.effectiveDate).toISOString().split("T")[0] : "");
      setSignerTitle(sk.signerTitle || "Ketua STIMI YAPMI Makassar");
      setSignerName(sk.signerName || "");
      setSignerNidn(sk.signerNidn || "");
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [id]);

  const buildPayload = () => ({
    title: title.trim(),
    skNumber: skNumber.trim(),
    manualNumberOverride: skNumber.trim() !== "-" && skNumber.trim() !== "",
    konsideranMenimbang: menimbang.split("\n").filter((t) => t.trim() !== ""),
    dasarHukum: mengingat.split("\n").filter((t) => t.trim() !== ""),
    diktumMenetapkan: menetapkan.split("\n").filter((t) => t.trim() !== ""),
    effectiveDate: effectiveDate || undefined,
    signerTitle: signerTitle.trim(),
    signerName: signerName.trim(),
    signerNidn: signerNidn.trim(),
  });

  const handleSave = async () => {
    try {
      setSaving(true);
      const res = await fetch(`/api/admin/sk-generator/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(buildPayload()),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message);

      toast.success("Draft SK berhasil disimpan.");
      queryClient.invalidateQueries({ queryKey: ["admin_sk_generator"] });
      fetchData();
    } catch (err: any) {
      toast.error(err.message || "Gagal menyimpan draft SK.");
    } finally {
      setSaving(false);
    }
  };

  const handleFinalize = async () => {
    if (!skNumber.trim() || skNumber.trim() === "-") {
      toast.warning("Isi Nomor SK terlebih dahulu sebelum memfinalisasi.");
      return;
    }
    const ok = await confirm({
      title: "Finalisasi SK?",
      message: "Setelah berstatus Final, isi SK tidak dapat diubah langsung. Perubahan berikutnya dilakukan melalui revisi baru.",
      confirmLabel: "Finalisasi SK",
      tone: "warning",
    });
    if (!ok) return;
    try {
      setSaving(true);
      // Simpan perubahan form terlebih dahulu agar Nomor SK dan isi terbaru ikut difinalisasi
      const saveRes = await fetch(`/api/admin/sk-generator/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(buildPayload()),
      });
      const saveJson = await saveRes.json();
      if (!saveRes.ok) throw new Error(saveJson.message || "Gagal menyimpan perubahan sebelum finalisasi.");

      const res = await fetch(`/api/admin/sk-generator/${id}/finalize`, { method: "POST" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message);

      toast.success("SK berhasil difinalisasi.");
      queryClient.invalidateQueries({ queryKey: ["admin_sk_generator"] });
      fetchData();
    } catch (err: any) {
      toast.error(err.message || "Gagal memfinalisasi SK.");
    } finally {
      setSaving(false);
    }
  };

  const handleRevision = async () => {
    const ok = await confirm({
      title: "Buat Revisi SK?",
      message: "Akan dibuat draf revisi baru berdasarkan isi SK ini.",
      confirmLabel: "Buat Revisi",
    });
    if (!ok) return;
    try {
      setSaving(true);
      const res = await fetch(`/api/admin/sk-generator/${id}/revision`, { method: "POST" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message);

      toast.info("Draft revisi dibuat. Mengalihkan...");
      router.push(`/dashboard/admin/sk-generator/${json.data._id}`);
    } catch (err: any) {
      toast.error(err.message || "Gagal membuat revisi.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div style={{ padding: 40, textAlign: "center", color: "var(--md-on-surface-variant)" }}>
        Memuat detail SK...
      </div>
    );
  }
  if (!data) {
    return <AlertNotice tone="error" message={error || "Data SK tidak ditemukan."} />;
  }

  const sk = data.sk;
  const isFinal = sk.status === "FINAL";
  const labelStyle: React.CSSProperties = {
    display: "block",
    fontSize: 12.5,
    fontWeight: 600,
    color: "var(--md-on-surface-variant)",
    marginBottom: 6,
  };

  return (
    <div style={{ width: "100%", paddingBottom: 40 }}>
      <PageHero
        badgeText={sk.version > 1 ? `Revisi ${sk.version}` : undefined}
        title={SK_LABELS[sk.skType as SkType] || sk.skType}
        subtitle="Lengkapi nomor, isi keputusan, pejabat penandatangan, dan lampiran."
        tone={isFinal ? "success" : "info"}
        rightContent={
          <Link href="/dashboard/admin/sk-generator" className="reksa-btn reksa-btn-secondary">
            <IconChevronLeft size={15} />
            <span>Kembali ke SK Generator</span>
          </Link>
        }
      />

      <div style={{ display: "flex", gap: 20, flexWrap: "wrap", alignItems: "flex-start" }}>
        {/* Editor Form */}
        <div className="md-card" style={{ flex: "1 1 500px", padding: 22, borderRadius: 14 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 18 }}>
            <span
              style={{
                fontSize: 11,
                fontWeight: 700,
                padding: "4px 10px",
                borderRadius: 6,
                background:
                  sk.status === "FINAL"
                    ? "var(--md-success-container)"
                    : sk.status === "DRAFT"
                    ? "var(--md-primary-container)"
                    : "var(--md-warning-container)",
                color:
                  sk.status === "FINAL"
                    ? "var(--md-success)"
                    : sk.status === "DRAFT"
                    ? "var(--md-on-primary-container)"
                    : "var(--md-warning)",
              }}
            >
              {sk.status === "FINAL"
                ? "Final"
                : sk.status === "DRAFT"
                ? "Draft"
                : sk.status === "REVISI"
                ? "Revisi"
                : "Dibatalkan"}
            </span>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <div>
              <label style={labelStyle}>Nomor SK</label>
              <input
                type="text"
                value={skNumber}
                onChange={(e) => setSkNumber(e.target.value)}
                disabled={isFinal}
                className="reksa-input"
                style={{ fontFamily: "monospace" }}
              />
            </div>

            <div>
              <label style={labelStyle}>Judul / Tentang</label>
              <textarea
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                disabled={isFinal}
                rows={2}
                className="reksa-input"
                style={{ resize: "vertical" }}
              />
            </div>

            <div>
              <label style={labelStyle}>Menimbang (Satu poin per baris)</label>
              <textarea
                value={menimbang}
                onChange={(e) => setMenimbang(e.target.value)}
                disabled={isFinal}
                rows={4}
                className="reksa-input"
                style={{ resize: "vertical" }}
              />
            </div>

            <div>
              <label style={labelStyle}>Mengingat / Dasar Hukum (Satu poin per baris)</label>
              <textarea
                value={mengingat}
                onChange={(e) => setMengingat(e.target.value)}
                disabled={isFinal}
                rows={5}
                className="reksa-input"
                style={{ resize: "vertical" }}
              />
            </div>

            <div>
              <label style={labelStyle}>Memutuskan / Menetapkan (Satu poin per baris)</label>
              <textarea
                value={menetapkan}
                onChange={(e) => setMenetapkan(e.target.value)}
                disabled={isFinal}
                rows={5}
                className="reksa-input"
                style={{ resize: "vertical" }}
              />
            </div>

            <div
              style={{
                borderTop: "1px solid var(--md-outline-variant)",
                paddingTop: 14,
                display: "grid",
                gap: 12,
                gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
              }}
            >
              <div>
                <label style={labelStyle}>Tanggal Penetapan</label>
                <input
                  type="date"
                  value={effectiveDate}
                  onChange={(e) => setEffectiveDate(e.target.value)}
                  disabled={isFinal}
                  className="reksa-input"
                />
              </div>
              <div>
                <label style={labelStyle}>Jabatan Penandatangan</label>
                <input
                  type="text"
                  value={signerTitle}
                  onChange={(e) => setSignerTitle(e.target.value)}
                  disabled={isFinal}
                  className="reksa-input"
                />
              </div>
              <div>
                <label style={labelStyle}>Nama Pejabat Penandatangan</label>
                <input
                  type="text"
                  value={signerName}
                  onChange={(e) => setSignerName(e.target.value)}
                  disabled={isFinal}
                  placeholder="Nama lengkap & gelar"
                  className="reksa-input"
                />
              </div>
              <div>
                <label style={labelStyle}>NIDN / NIP Penandatangan</label>
                <input
                  type="text"
                  value={signerNidn}
                  onChange={(e) => setSignerNidn(e.target.value)}
                  disabled={isFinal}
                  placeholder="Opsional"
                  className="reksa-input"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Sidebar Aksi & Lampiran */}
        <div style={{ flex: "1 1 380px", display: "flex", flexDirection: "column", gap: 16 }}>
          <div className="md-card" style={{ padding: 20, borderRadius: 14 }}>
            <h3 style={{ fontSize: 14.5, fontWeight: 700, color: "var(--md-on-surface)", marginBottom: 14 }}>
              Aksi Dokumen
            </h3>

            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              <Link
                href={`/dashboard/admin/sk-generator/${id}/preview`}
                target="_blank"
                className="reksa-btn reksa-btn-secondary"
                style={{ width: "100%" }}
              >
                <IconPrinter size={15} /> Preview & Cetak SK
              </Link>

              {!isFinal && (
                <>
                  <button
                    type="button"
                    onClick={handleSave}
                    disabled={saving}
                    className="reksa-btn reksa-btn-secondary"
                    style={{ width: "100%" }}
                  >
                    Simpan Draf
                  </button>
                  <button
                    type="button"
                    onClick={handleFinalize}
                    disabled={saving}
                    className="reksa-btn reksa-btn-primary"
                    style={{ width: "100%" }}
                  >
                    Finalisasi SK
                  </button>
                </>
              )}

              {isFinal && (
                <>
                  <p style={{ fontSize: 12, color: "var(--md-on-surface-variant)", margin: 0, lineHeight: 1.5 }}>
                    SK ini sudah <strong>Final</strong> dan terkunci. Untuk mengubah isi atau lampiran, buat revisi baru.
                  </p>
                  <button
                    type="button"
                    onClick={handleRevision}
                    disabled={saving}
                    className="reksa-btn"
                    style={{
                      width: "100%",
                      background: "var(--md-warning-container)",
                      color: "var(--md-warning)",
                    }}
                  >
                    Buat Revisi SK
                  </button>
                </>
              )}
            </div>
          </div>

          <div className="md-card" style={{ padding: 20, borderRadius: 14 }}>
            <h3 style={{ fontSize: 14.5, fontWeight: 700, color: "var(--md-on-surface)", marginBottom: 14 }}>
              Lampiran SK
            </h3>
            <SkLampiranManager sk={sk} isFinal={isFinal} onRefresh={fetchData} />
          </div>
        </div>
      </div>
    </div>
  );
}
