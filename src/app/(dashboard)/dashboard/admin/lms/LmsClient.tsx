"use client";

import React from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { PageHero } from "@/components/dashboard/UIComponents";
import { useFeedback } from "@/components/dashboard/FeedbackProvider";
import Link from "next/link";

type MissingMatkul = {
  id: string;
  kode: string;
  namaMatkul: string;
  pgCount: number;
};

type KlasterModul = {
  id: string;
  namaKlaster: string;
  deskripsi: string;
  lmsDeskripsi: string;
  kkmScore: number;
  maxAttempts: number;
  examDurationMinutes: number | null;
  matkulCount: number;
  soalCount: number;
  videoCount: number;
  pdfCount: number;
  descriptionFilledCount: number;
  pretestCount: number;
  materialCount: number;
  hasKlasterIntro: boolean;
  missingPgMatkuls: MissingMatkul[];
  isReady: boolean;
  minPgPerMatkul: number;
  isActive: boolean;
  attemptStats?: {
    completedCount: number;
    retakeCount: number;
    attempt2PassedCount: number;
  };
};

export function LmsClient({ basePath = "/dashboard/admin/lms" }: { basePath?: string }) {
  const queryClient = useQueryClient();
  const { toast } = useFeedback();

  const { data: modulesData, isLoading } = useQuery({
    queryKey: ["assessment_klasters"],
    queryFn: async () => {
      const res = await fetch("/api/admin/asesmen");
      if (!res.ok) throw new Error("Failed to fetch klaster modules");
      return res.json() as Promise<{ data: KlasterModul[] }>;
    },
  });

  const toggleActiveMutation = useMutation({
    mutationFn: async ({ id, isActive }: { id: string; isActive: boolean }) => {
      const res = await fetch(`/api/admin/asesmen/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive }),
      });
      if (!res.ok) throw new Error("Failed to update active status");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["assessment_klasters"] });
      toast.success("Status aktif modul diperbarui.");
    },
    onError: () => {
      toast.error("Gagal memperbarui status aktif modul.");
    },
  });

  const modules = modulesData?.data || [];
  const readyCount = modules.filter((m) => m.isReady).length;
  const totalMaterials = modules.reduce((sum, m) => sum + (m.materialCount || 0), 0);
  const totalPretest = modules.reduce((sum, m) => sum + (m.pretestCount || 0), 0);
  const totalSoal = modules.reduce((sum, m) => sum + (m.soalCount || 0), 0);

  return (
    <div style={{ width: "100%" }}>
      <PageHero
        title="Manajemen Asesmen (LMS)"
        subtitle="Kelola deskripsi, video pembelajaran, modul PDF, dan bank soal PG berbasis CPMK per klaster."
        rightContent={
          <Link href={`${basePath}/monitoring`} className="reksa-btn reksa-btn-secondary">
            Monitoring & Audit Skor
          </Link>
        }
      />

      {/* KPI Ringkas Konten */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
          gap: 14,
          marginBottom: 20,
        }}
      >
        {[
          { label: "Total Klaster", value: modules.length, tone: "var(--md-on-surface)" },
          { label: "Klaster Siap", value: `${readyCount}/${modules.length}`, tone: "var(--md-success)" },
          { label: "Unit Materi Aktif", value: totalMaterials, tone: "var(--md-on-surface)" },
          { label: "Total Pretest", value: totalPretest, tone: "var(--md-on-surface)" },
          { label: "Total Soal PG", value: totalSoal, tone: "var(--md-primary)" },
        ].map((kpi) => (
          <div key={kpi.label} className="md-card" style={{ padding: "16px 18px", borderRadius: 12 }}>
            <div style={{ fontSize: 11.5, fontWeight: 600, color: "var(--md-on-surface-variant)", textTransform: "uppercase", letterSpacing: "0.04em" }}>
              {kpi.label}
            </div>
            <div style={{ fontSize: 24, fontWeight: 700, color: kpi.tone, marginTop: 6, fontVariantNumeric: "tabular-nums" }}>
              {kpi.value}
            </div>
          </div>
        ))}
      </div>

      <div className="md-card" style={{ overflow: "hidden", borderRadius: 14 }}>
        <div
          style={{
            padding: "18px 20px",
            borderBottom: "1px solid var(--md-outline-variant)",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 12,
            flexWrap: "wrap",
          }}
        >
          <div>
            <h2 style={{ fontSize: 15.5, fontWeight: 700, color: "var(--md-on-surface)", margin: 0 }}>
              Modul Klaster Asesmen
            </h2>
            <p style={{ margin: "3px 0 0 0", fontSize: 12.5, color: "var(--md-on-surface-variant)" }}>
              Kelola kesiapan materi dan bank soal tiap klaster. Riwayat nilai peserta dapat dilihat melalui tombol Monitoring & Audit Skor.
            </p>
          </div>
        </div>

        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 780 }}>
            <thead>
              <tr style={{ background: "var(--md-surface-2)", borderBottom: "1px solid var(--md-outline-variant)" }}>
                {["Klaster Modul", "Kesiapan & Statistik Konten", "Aksi"].map((heading) => (
                  <th
                    key={heading}
                    style={{
                      padding: "12px 18px",
                      textAlign: heading === "Aksi" ? "right" : "left",
                      fontSize: 11.5,
                      textTransform: "uppercase",
                      color: "var(--md-on-surface-variant)",
                      letterSpacing: "0.04em",
                      fontWeight: 700,
                    }}
                  >
                    {heading}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan={3} style={{ padding: 32, textAlign: "center", color: "var(--md-on-surface-variant)" }}>
                    Memuat data klaster...
                  </td>
                </tr>
              ) : modules.length === 0 ? (
                <tr>
                  <td colSpan={3} style={{ padding: 32, textAlign: "center", color: "var(--md-on-surface-variant)" }}>
                    Belum ada klaster. Buat klaster di menu Data Klaster terlebih dahulu.
                  </td>
                </tr>
              ) : (
                modules.map((module) => (
                  <tr
                    key={module.id}
                    className="account-table-row"
                    style={{ borderBottom: "1px solid var(--md-outline-variant)" }}
                  >
                    <td style={{ padding: "16px 18px", maxWidth: 320 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4, flexWrap: "wrap" }}>
                        <strong style={{ color: "var(--md-on-surface)", fontSize: 14, lineHeight: 1.3 }}>
                          {module.namaKlaster}
                        </strong>
                        <span
                          style={{
                            fontSize: 10.5,
                            fontWeight: 700,
                            padding: "2px 8px",
                            borderRadius: 99,
                            background: module.isReady ? "var(--md-success-container)" : "var(--md-warning-container)",
                            color: module.isReady ? "var(--md-success)" : "var(--md-warning)",
                          }}
                        >
                          {module.isReady ? "SIAP" : "BELUM LENGKAP"}
                        </span>
                      </div>
                      <span style={{ display: "block", color: "var(--md-on-surface-variant)", fontSize: 12 }}>
                        {module.matkulCount} Mata Kuliah · KKM {module.kkmScore}
                        {module.examDurationMinutes ? ` · ${module.examDurationMinutes} menit` : ""}
                      </span>
                    </td>

                    <td style={{ padding: "16px 18px", maxWidth: 420 }}>
                      <div style={{ display: "flex", flexWrap: "wrap", gap: 6, fontSize: 11, fontWeight: 700 }}>
                        <span style={{ color: "var(--md-on-primary-container)", background: "var(--md-primary-container)", padding: "3px 8px", borderRadius: 6 }}>
                          {module.materialCount} Materi · {module.videoCount} Video · {module.pdfCount} PDF
                        </span>
                        <span style={{ color: "var(--md-on-surface-variant)", background: "var(--md-surface-2)", padding: "3px 8px", borderRadius: 6 }}>
                          {module.pretestCount} Pretest
                        </span>
                        <span
                          style={{
                            color: module.missingPgMatkuls.length === 0 && module.soalCount > 0 ? "var(--md-success)" : "var(--md-error)",
                            background: module.missingPgMatkuls.length === 0 && module.soalCount > 0 ? "var(--md-success-container)" : "var(--md-error-container)",
                            padding: "3px 8px",
                            borderRadius: 6,
                          }}
                        >
                          {module.soalCount} Soal PG
                        </span>
                      </div>

                      {!module.isReady && (
                        <div style={{ marginTop: 6, fontSize: 11.5, color: "var(--md-warning)", lineHeight: 1.4 }}>
                          {!module.hasKlasterIntro && <div>• Deskripsi pengantar klaster belum diisi.</div>}
                          {module.materialCount === 0 && <div>• Belum ada materi pembelajaran aktif.</div>}
                          {module.missingPgMatkuls.length > 0 && (
                            <div>
                              • {module.missingPgMatkuls.length} matkul &lt; {module.minPgPerMatkul} soal PG:{" "}
                              {module.missingPgMatkuls.slice(0, 3).map((m) => `${m.kode} (${m.pgCount})`).join(", ")}
                              {module.missingPgMatkuls.length > 3 ? ", ..." : ""}
                            </div>
                          )}
                        </div>
                      )}
                    </td>

                    <td style={{ padding: "16px 18px", textAlign: "right" }}>
                      <div style={{ display: "flex", flexDirection: "column", gap: 10, alignItems: "flex-end" }}>
                        <ToggleSwitch
                          label="Modul Aktif"
                          checked={module.isActive !== false}
                          activeColor="var(--md-success)"
                          onToggle={(val, done, revert) => {
                            toggleActiveMutation.mutate(
                              { id: module.id, isActive: val },
                              { onSettled: done, onError: revert }
                            );
                          }}
                        />
                        <Link
                          href={`${basePath}/${module.id}`}
                          className="reksa-btn reksa-btn-primary"
                          style={{ minHeight: 32, padding: "0 14px", fontSize: 12 }}
                        >
                          Kelola Materi & Soal
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function ToggleSwitch({
  label,
  checked,
  activeColor,
  onToggle,
}: {
  label: string;
  checked: boolean;
  activeColor: string;
  onToggle: (next: boolean, onSettled: () => void, onError: () => void) => void;
}) {
  const [isOn, setIsOn] = React.useState(checked);
  const [isLoading, setIsLoading] = React.useState(false);

  React.useEffect(() => {
    setIsOn(checked);
  }, [checked]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const next = e.target.checked;
    setIsOn(next);
    setIsLoading(true);
    onToggle(
      next,
      () => setIsLoading(false),
      () => setIsOn(!next)
    );
  };

  return (
    <label
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 6,
        cursor: isLoading ? "not-allowed" : "pointer",
        fontSize: 11.5,
        fontWeight: 600,
        color: "var(--md-on-surface-variant)",
        opacity: isLoading ? 0.6 : 1,
      }}
    >
      {label}
      <div style={{ position: "relative", width: 34, height: 20 }}>
        <input
          type="checkbox"
          checked={isOn}
          disabled={isLoading}
          onChange={handleChange}
          style={{
            appearance: "none",
            width: "100%",
            height: "100%",
            background: isOn ? activeColor : "var(--md-outline)",
            borderRadius: 999,
            margin: 0,
            cursor: isLoading ? "not-allowed" : "pointer",
            outline: "none",
            transition: "background 150ms ease",
          }}
        />
        <div
          style={{
            position: "absolute",
            top: 2,
            left: isOn ? 16 : 2,
            width: 16,
            height: 16,
            background: "#ffffff",
            borderRadius: "50%",
            pointerEvents: "none",
            transition: "left 150ms ease",
            boxShadow: "0 1px 3px rgba(0,0,0,0.25)",
          }}
        />
      </div>
    </label>
  );
}
