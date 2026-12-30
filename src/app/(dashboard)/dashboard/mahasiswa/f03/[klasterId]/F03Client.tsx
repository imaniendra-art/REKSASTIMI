"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { AlertNotice, PageHero } from "@/components/dashboard/UIComponents";
import { useFeedback } from "@/components/dashboard/FeedbackProvider";

type FormValue = {
  tingkatKemampuan: string;
  jenisBukti: number[];
  buktiFileUrl: string;
};

function isFilled(value?: FormValue) {
  return !!value?.tingkatKemampuan && Array.isArray(value?.jenisBukti) && value.jenisBukti.length > 0;
}

function safeUrl(value?: string) {
  const url = value?.trim();
  if (!url) return "";
  return /^https?:\/\//i.test(url) ? url : "";
}

export default function F03Client({ klasterId }: { klasterId: string }) {
  const router = useRouter();
  const { toast } = useFeedback();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [formValues, setFormValues] = useState<Record<string, FormValue>>({});

  useEffect(() => {
    fetch(`/api/mahasiswa/f03/${klasterId}?t=${new Date().getTime()}`)
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok) throw new Error(json.reason || json.message || "Gagal mengambil data");
        return json;
      })
      .then((json) => {
        setData(json);

        const initialForm: Record<string, FormValue> = {};
        json.matkuls.forEach((m: any) => {
          const courseId = m._id.toString();
          const existing = json.existingF03.find((entry: any) => entry.courseId === courseId);
          initialForm[courseId] = {
            tingkatKemampuan: existing?.tingkatKemampuan || "",
            jenisBukti: existing?.jenisBukti || [],
            buktiFileUrl: existing?.buktiFileUrl || ""
          };
        });
        setFormValues(initialForm);
        setLoading(false);
      })
      .catch((err) => {
        setError(err.message);
        setLoading(false);
      });
  }, [klasterId]);

  const handleSelectBukti = (courseId: string, buktiId: number) => {
    setFormValues(prev => {
      const current = prev[courseId]?.jenisBukti || [];
      const nextJenisBukti = current.includes(buktiId)
        ? current.filter((id) => id !== buktiId)
        : [...current, buktiId];

      return {
        ...prev,
        [courseId]: {
          ...(prev[courseId] || { tingkatKemampuan: "", buktiFileUrl: "", jenisBukti: [] }),
          jenisBukti: nextJenisBukti
        }
      };
    });
  };

  const handleInputChange = (courseId: string, field: keyof FormValue, value: string) => {
    setFormValues(prev => ({
      ...prev,
      [courseId]: {
        ...(prev[courseId] || { tingkatKemampuan: "", buktiFileUrl: "", jenisBukti: [] }),
        [field]: value
      }
    }));
  };

  const saveF03 = async (isSubmitted: boolean) => {
    setSaving(true);

    const entries = Object.keys(formValues).map(courseId => ({
      courseId,
      ...formValues[courseId]
    }));

    try {
      const res = await fetch(`/api/mahasiswa/f03/${klasterId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ entries, isSubmitted })
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message);

      toast.success(isSubmitted ? "F03 berhasil diajukan ulang!" : "F03 berhasil disimpan sebagai draft!");
      if (isSubmitted) {
        router.push("/dashboard/mahasiswa/f03");
      } else {
        const refreshRes = await fetch(`/api/mahasiswa/f03/${klasterId}?t=${Date.now()}`);
        if (refreshRes.ok) {
          setData(await refreshRes.json());
        }
      }
    } catch (err: any) {
      toast.error("Gagal menyimpan: " + err.message);
    } finally {
      setSaving(false);
    }
  };

  const progress = useMemo(() => {
    const total = data?.matkuls?.length || 0;
    const filled = Object.values(formValues).filter(isFilled).length;
    const existing = data?.existingF03 || [];
    const submitted = existing.length > 0 && existing.every((entry: any) => entry.isSubmitted);
    const hasDraft = existing.length > 0 && !submitted;

    return {
      total,
      filled,
      empty: Math.max(total - filled, 0),
      percent: total > 0 ? Math.round((filled / total) * 100) : 0,
      label: submitted ? "Tersimpan" : hasDraft || filled > 0 ? "Draft" : "Belum Lengkap",
      submitted
    };
  }, [data, formValues]);

  if (loading) {
    return (
      <main className="mx-auto w-full max-w-5xl px-4 py-10 lg:px-8">
        <div className="rounded-2xl px-6 py-12 text-center text-sm font-semibold shadow-sm" style={{ background: "var(--md-surface-1)", border: "1px solid var(--md-outline-variant)", color: "var(--md-on-surface-variant)" }}>
          Memuat form F03...
        </div>
      </main>
    );
  }

  if (error) {
    return (
      <main className="mx-auto w-full max-w-4xl px-4 py-8 lg:px-8">
        <section className="rounded-2xl px-6 py-10 text-center shadow-sm" style={{ background: "var(--md-warning-container)", border: "1px solid var(--md-warning)" }}>
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full text-xl font-black" style={{ background: "var(--md-surface-1)", color: "var(--md-warning)" }}>
            !
          </div>
          <h1 className="text-lg font-extrabold" style={{ color: "var(--md-on-surface)" }}>F03 belum dapat diakses</h1>
          <p className="mx-auto mt-2 max-w-xl text-sm leading-6" style={{ color: "var(--md-on-surface-variant)" }}>
            {error || "F03 belum dapat diakses. Selesaikan Tes Kompetensi terlebih dahulu."}
          </p>
          <button
            onClick={() => router.push("/dashboard/mahasiswa/f03")}
            className="reksa-btn reksa-btn-secondary mt-6"
          >
            Kembali ke Daftar F03
          </button>
        </section>
      </main>
    );
  }

  return (
    <div style={{ width: "100%", margin: "0 auto", paddingBottom: 60 }}>

      <PageHero
        tone="secondary"
        title={data.klaster.namaKlaster}
        subtitle="Lengkapi evaluasi diri dan bukti portofolio untuk setiap mata kuliah yang diklaim pada F02."
        rightContent={
          <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: 12 }}>
            {[
              { label: "Sertifikat LMS", value: data.attempt?.certificateNumber || "Belum diikuti", mono: Boolean(data.attempt?.certificateNumber) },
              { label: "Test Kompetensi", value: data.attempt?.completed ? "Selesai" : "Opsional (+Poin)", mono: false },
              { label: "Progress F03", value: `${progress.percent}%`, mono: true },
              { label: "Status", value: progress.label, mono: false },
            ].map((info) => (
              <div key={info.label} style={{ background: "rgba(255,255,255,0.12)", borderRadius: 12, padding: "10px 12px", border: "1px solid rgba(255,255,255,0.2)", color: "#fff" }}>
                <p style={{ fontSize: 12, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.06em", opacity: 0.8, marginBottom: 3 }}>
                  {info.label}
                </p>
                <p style={{ fontWeight: 700, fontSize: 13, fontVariantNumeric: info.mono ? "tabular-nums" : "normal" }}>
                  {info.value}
                </p>
              </div>
            ))}
          </div>
        }
      />

      {!data.attempt?.completed && (
        <div style={{ marginTop: 16 }}>
          <AlertNotice
            tone="info"
            title="Saran: Tingkatkan Poin Pengakuan SKS via Test Kompetensi LMS"
            message={
              <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
                <span>
                  Anda dapat langsung mengisi F-03 sekarang. Namun jika ingin menambah nilai dan bukti sertifikat
                  pendukung untuk pertimbangan penilai, silakan ikuti{" "}
                  <strong>Test Kompetensi RPL (LMS)</strong> untuk klaster ini.
                </span>
                <Link href={`/dashboard/mahasiswa/asesmen/${klasterId}`} className="reksa-btn reksa-btn-secondary" style={{ whiteSpace: "nowrap" }}>
                  Ikuti Test Kompetensi Klaster →
                </Link>
              </div>
            }
          />
        </div>
      )}

      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_320px]" style={{ marginTop: 16 }}>
        <div className="min-w-0 space-y-5">
          {data.matkuls.length === 0 ? (
            <section className="rounded-2xl px-6 py-12 text-center shadow-sm" style={{ background: "var(--md-surface-1)", border: "1px solid var(--md-outline-variant)" }}>
              <h2 className="text-lg font-extrabold" style={{ color: "var(--md-on-surface)" }}>Mata kuliah belum tersedia</h2>
              <p className="mt-2 text-sm leading-6" style={{ color: "var(--md-on-surface-variant)" }}>Belum ada mata kuliah yang dapat diisi pada F03 klaster ini.</p>
            </section>
          ) : (
            data.matkuls.map((m: any, index: number) => {
              const courseId = m._id.toString();
              const value = formValues[courseId];
              const existingEntry = (data.existingF03 || []).find((entry: any) => entry.courseId === courseId);
              const needsRevision = existingEntry?.revisionStatus === "NEED_REVISION";
              const complete = isFilled(value);
              const evidenceUrl = safeUrl(value?.buktiFileUrl);

              return (
                <section
                  key={courseId}
                  className="md-card"
                  style={{
                    overflow: "hidden",
                    marginBottom: 24,
                    border: needsRevision ? "1.5px solid var(--md-error)" : undefined,
                  }}
                >
                  {/* Header Card */}
                  <div style={{ padding: "14px 20px", borderBottom: "1px solid var(--md-outline-variant)", background: "var(--md-surface-2)", display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
                    <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8 }}>
                      <span className="md-chip" style={{ fontWeight: 700, fontSize: 12, padding: "4px 10px" }}>
                        Mata Kuliah {index + 1}
                      </span>
                      <span style={{
                        display: "inline-flex", alignItems: "center", gap: 4,
                        padding: "4px 10px", borderRadius: 6, fontSize: 12, fontWeight: 700, letterSpacing: "0.03em", textTransform: "uppercase",
                        background: complete ? "var(--md-success-container)" : "var(--md-error-container)",
                        color: complete ? "var(--md-success)" : "var(--md-error)",
                        border: `1px solid ${complete ? "var(--md-success)" : "var(--md-error)"}`,
                      }}>
                        {complete ? "✓ Lengkap" : "Belum Lengkap"}
                      </span>
                      {needsRevision && (
                        <span style={{
                          display: "inline-flex", alignItems: "center", gap: 4,
                          padding: "4px 10px", borderRadius: 6, fontSize: 12, fontWeight: 700, letterSpacing: "0.03em", textTransform: "uppercase",
                          background: "var(--md-error-container)",
                          color: "var(--md-error)",
                          border: "1px solid var(--md-error)",
                        }}>
                          Perlu Perbaikan Bukti
                        </span>
                      )}
                    </div>
                    <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                      {(() => {
                        const res = data.attempt?.matkulResults?.find((r: any) => String(r.matkulId) === courseId);
                        if (res && res.finalGrade) {
                          return (
                            <span style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "4px 10px", background: "var(--md-surface-1)", border: "1px solid var(--md-outline-variant)", borderRadius: 6, fontSize: 12, fontWeight: 600, color: "var(--md-on-surface-variant)" }}>
                              Nilai Tes: <strong style={{ fontSize: 14, color: "var(--md-primary)" }}>{res.finalGrade}</strong>
                            </span>
                          );
                        }
                        return null;
                      })()}
                      {evidenceUrl && (
                        <a
                          href={evidenceUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{
                            display: "inline-flex", alignItems: "center", padding: "4px 12px",
                            borderRadius: "var(--md-radius-full)", background: "var(--md-primary-container)",
                            color: "var(--md-primary)", fontSize: 12, fontWeight: 700, border: "1px solid var(--md-outline-variant)"
                          }}
                        >
                          Buka Bukti &rarr;
                        </a>
                      )}
                    </div>
                  </div>

                  {/* Body Card */}
                  <div style={{ padding: "20px 24px 28px" }}>
                    {needsRevision && (
                      <div style={{ marginBottom: 16 }}>
                        <AlertNotice
                          tone="error"
                          title="Permintaan Perbaikan dari Tim Penilai"
                          message={
                            <span>
                              {existingEntry?.revisionReason || "Link bukti portofolio perlu diperbaiki agar dapat diakses oleh penilai."}
                            </span>
                          }
                        />
                      </div>
                    )}
                    <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "flex-start", gap: 16, marginBottom: 20 }}>
                      <div style={{ flex: "1 1 500px" }}>
                        <h2 style={{ fontSize: 18, fontWeight: 700, color: "var(--md-on-surface)", marginBottom: 2, lineHeight: 1.3 }}>{m.namaMatkul}</h2>
                        <p style={{ fontSize: 13, fontWeight: 700, color: "var(--md-on-surface-variant)" }}>{m.kode || "Kode belum tersedia"}</p>
                        
                        {m.deskripsi && (
                          <div style={{ marginTop: 12, padding: "12px", background: "var(--md-surface-2)", borderRadius: 8, border: "1px solid var(--md-outline-variant)", fontSize: 12, lineHeight: 1.6, color: "var(--md-on-surface)" }}>
                            <strong style={{ display: "block", marginBottom: 4, color: "var(--md-on-surface-variant)" }}>Deskripsi:</strong>
                            {m.deskripsi}
                          </div>
                        )}

                        {m.cpmkList && m.cpmkList.length > 0 && (
                          <div style={{ marginTop: 12 }}>
                            <strong style={{ fontSize: 12, color: "var(--md-on-surface-variant)", marginBottom: 6, display: "block" }}>Capaian Pembelajaran (CPMK):</strong>
                            <ul style={{ margin: 0, paddingLeft: 18, fontSize: 12, lineHeight: 1.5, color: "var(--md-on-surface)" }}>
                              {m.cpmkList.map((c: any) => (
                                <li key={c._id} style={{ marginBottom: 4 }}>{c.deskripsiCpmk}</li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>

                      {/* Input: Tingkat Kemampuan & Link Bukti (Diperkecil / Dibuat Sebelah Kanan jika layar lebar) */}
                      <div style={{ flex: "0 1 340px", width: "100%", display: "flex", flexDirection: "column", gap: 16, background: "var(--md-surface-2)", padding: 16, borderRadius: 12, border: "1px solid var(--md-outline-variant)" }}>
                        <div>
                          <label style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", fontSize: 12, fontWeight: 700, color: "var(--md-on-surface)", marginBottom: 6 }}>
                            <span>Tingkat Kemampuan</span>
                          </label>
                          <select
                            style={{
                              width: "100%", height: 40, padding: "0 12px", borderRadius: "var(--md-radius-sm)",
                              border: "1px solid var(--md-outline)", background: "var(--md-surface-1)",
                              fontSize: 13, fontWeight: 700, color: "var(--md-on-surface)", outline: "none",
                              transition: "border-color 180ms, box-shadow 180ms",
                            }}
                            value={value?.tingkatKemampuan || ""}
                            onChange={(e) => handleInputChange(courseId, "tingkatKemampuan", e.target.value)}
                            onFocus={e => { e.target.style.borderColor = "var(--md-primary)"; e.target.style.boxShadow = "0 0 0 2px rgba(26,86,219,0.12)"; }}
                            onBlur={e => { e.target.style.borderColor = "var(--md-outline)"; e.target.style.boxShadow = "none"; }}
                          >
                            <option value="" disabled>Pilih tingkat kemampuan</option>
                            {["Sangat Baik", "Baik", "Cukup", "Kurang"].map(k => (
                              <option key={k} value={k}>{k}</option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "var(--md-on-surface)", marginBottom: 6 }}>
                            Link Bukti Portofolio
                          </label>
                          <input
                            type="url"
                            placeholder="https://drive.google.com/..."
                            value={value?.buktiFileUrl || ""}
                            onChange={(e) => handleInputChange(courseId, "buktiFileUrl", e.target.value)}
                            style={{
                              width: "100%", height: 40, padding: "0 12px", borderRadius: "var(--md-radius-sm)",
                              border: `1px solid ${needsRevision ? "var(--md-error)" : "var(--md-outline)"}`, background: "var(--md-surface-1)",
                              fontSize: 13, fontWeight: 600, color: "var(--md-on-surface)", outline: "none",
                              transition: "border-color 180ms, box-shadow 180ms",
                            }}
                            onFocus={e => { e.target.style.borderColor = "var(--md-primary)"; e.target.style.boxShadow = "0 0 0 2px rgba(26,86,219,0.12)"; }}
                            onBlur={e => { e.target.style.borderColor = needsRevision ? "var(--md-error)" : "var(--md-outline)"; e.target.style.boxShadow = "none"; }}
                          />
                          <p style={{ fontSize: 11, color: "var(--md-on-surface-variant)", marginTop: 6, lineHeight: 1.45, marginBottom: 0 }}>
                            Pastikan akses Google Drive diatur ke <strong>Siapa saja yang memiliki link (Pelihat)</strong>.
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Jenis Bukti Grid (Lebih Padat) */}
                    <div>
                      <div style={{ marginBottom: 12, paddingBottom: 10, borderBottom: "1px dashed var(--md-outline)" }}>
                        <h3 style={{ fontSize: 13, fontWeight: 700, color: "var(--md-on-surface)", marginBottom: 2 }}>
                          Jenis Bukti Portofolio <span style={{ fontWeight: 500, color: "var(--md-on-surface-variant)", fontSize: 12 }}>(Pilih satu atau lebih)</span>
                        </h3>
                      </div>

                      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(180px, 1fr))", gap: 8 }}>
                        {data.jenisBuktiList.map((bukti: any) => {
                          const checked = !!value?.jenisBukti?.includes(bukti.id);
                          const numberStr = String(bukti.id).padStart(2, "0");
                          return (
                            <label
                              key={bukti.id}
                              style={{
                                display: "flex", alignItems: "center", gap: 8,
                                padding: "6px 10px", minHeight: 36,
                                borderRadius: 8,
                                border: checked ? "1px solid var(--md-primary)" : "1px solid var(--md-outline-variant)",
                                background: checked ? "var(--md-primary-container)" : "var(--md-surface-1)",
                                cursor: "pointer",
                                transition: "all 150ms ease",
                              }}
                              onMouseEnter={e => { if (!checked) { (e.currentTarget as HTMLElement).style.background = "var(--md-surface-2)"; }}}
                              onMouseLeave={e => { if (!checked) { (e.currentTarget as HTMLElement).style.background = "var(--md-surface-1)"; }}}
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => handleSelectBukti(courseId, bukti.id)}
                                style={{ position: "absolute", opacity: 0, width: 0, height: 0 }}
                              />
                              <span style={{
                                width: 20, height: 20, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center",
                                fontSize: 12, fontWeight: 700, flexShrink: 0,
                                background: checked ? "var(--md-primary)" : "var(--md-surface-2)",
                                color: checked ? "var(--md-on-primary)" : "var(--md-on-surface-variant)",
                                border: checked ? "none" : "1px solid var(--md-outline)",
                                transition: "background 150ms, color 150ms",
                              }}>
                                {checked ? "✓" : numberStr}
                              </span>
                              <span style={{
                                flex: 1, fontSize: 12, lineHeight: 1.35,
                                fontWeight: checked ? 800 : 600,
                                color: checked ? "var(--md-on-primary-container)" : "var(--md-on-surface)",
                                whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis"
                              }}>
                                {bukti.label}
                              </span>
                            </label>
                          );
                        })}
                      </div>
                    </div>

                  </div>
                </section>
              );
            })
          )}
        </div>

        <aside className="exam-sidebar" style={{ display: "flex", flexDirection: "column", gap: 16, position: "sticky", top: 96 }}>
          <div className="md-card" style={{ padding: 24 }}>
            <div style={{ marginBottom: 20 }}>
              <h2 style={{ fontSize: 18, fontWeight: 700, color: "var(--md-on-surface)", margin: 0 }}>Kelengkapan F03</h2>
            </div>

            <div style={{ display: "flex", gap: 8, marginBottom: 24, flexWrap: "wrap" }}>
              {[
                { label: "Total", value: progress.total, bg: "var(--md-surface-2)", color: "var(--md-on-surface)" },
                { label: "Diisi", value: progress.filled, bg: "var(--md-success-container)", color: "var(--md-success)" },
                { label: "Belum", value: progress.empty, bg: "var(--md-error-container)", color: "var(--md-error)" },
              ].map(s => (
                <div key={s.label} style={{ flex: 1, minWidth: "30%", textAlign: "center", padding: "12px 8px", borderRadius: "var(--md-radius-md)", background: s.bg }}>
                  <div style={{ fontSize: 22, fontWeight: 700, color: s.color, lineHeight: 1.1 }}>{s.value}</div>
                  <div style={{ fontSize: 12, fontWeight: 700, letterSpacing: "0.03em", textTransform: "uppercase", color: s.color, opacity: 0.9, marginTop: 4 }}>{s.label}</div>
                </div>
              ))}
            </div>

            <div style={{ marginBottom: 24 }}>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, fontWeight: 700, color: "var(--md-on-surface-variant)", marginBottom: 8 }}>
                <span>Status Kelengkapan</span>
                <span style={{ color: "var(--md-primary)" }}>{progress.percent}%</span>
              </div>
              <div style={{ height: 8, borderRadius: 99, background: "var(--md-outline-variant)", overflow: "hidden" }}>
                <div style={{ height: "100%", borderRadius: 99, background: "linear-gradient(90deg, var(--md-primary), var(--md-secondary))", width: `${progress.percent}%`, transition: "width 0.5s ease" }} />
              </div>
              <div style={{ marginTop: 12, display: "inline-flex", minHeight: 34, alignItems: "center", borderRadius: 8, background: "var(--md-surface-2)", padding: "0 12px", fontSize: 12, fontWeight: 700, textTransform: "uppercase", color: "var(--md-on-surface)" }}>
                {progress.label}
              </div>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <button
                onClick={() => saveF03(false)}
                disabled={saving}
                className="md-btn-outlined"
                style={{ width: "100%", padding: "12px 16px", fontSize: 13, fontWeight: 700, borderRadius: "var(--md-radius-full)", opacity: saving ? 0.6 : 1, cursor: saving ? "not-allowed" : "pointer" }}
              >
                {saving ? "Menyimpan..." : "Simpan Draft"}
              </button>
              <button
                onClick={() => saveF03(true)}
                disabled={saving}
                className="md-btn"
                style={{ width: "100%", padding: "12px 16px", fontSize: 13, fontWeight: 700, borderRadius: "var(--md-radius-full)", opacity: saving ? 0.6 : 1, cursor: saving ? "not-allowed" : "pointer" }}
              >
                {saving ? "Menyimpan..." : "Simpan F03"}
              </button>
              <Link
                href={`/mahasiswa/cetak-f03/${klasterId}`}
                className="md-btn"
                style={{ width: "100%", display: "inline-flex", justifyContent: "center", padding: "12px 16px", fontSize: 14, fontWeight: 700, borderRadius: 10, background: "var(--md-success)", color: "#fff" }}
              >
                Cetak F03
              </Link>
              <button
                onClick={() => router.push("/dashboard/mahasiswa/f03")}
                className="md-btn-outlined"
                style={{ width: "100%", padding: "12px 16px", fontSize: 13, fontWeight: 700, borderRadius: "var(--md-radius-full)", border: "1px solid var(--md-outline)", color: "var(--md-on-surface-variant)" }}
              >
                Kembali
              </button>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
