"use client";

import React from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { PageHero } from "@/components/dashboard/UIComponents";
import { useFeedback } from "@/components/dashboard/FeedbackProvider";
import Link from "next/link";

type KlasterModul = {
  id: string;
  namaKlaster: string;
  deskripsi: string;
  lmsDeskripsi: string;
  lmsVideos: string[];
  lmsDocuments: { title: string; url: string }[];
  matkulCount: number;
  soalCount: number;
  videoCount?: number;
  pretestCount?: number;
  materialCount?: number;
  gradeBooster?: boolean;
  isActive?: boolean;
  createdAt: string;
};

export function LmsClient() {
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

  const toggleBoosterMutation = useMutation({
    mutationFn: async ({ id, gradeBooster }: { id: string; gradeBooster: boolean }) => {
      const res = await fetch(`/api/admin/asesmen/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ gradeBooster }),
      });
      if (!res.ok) throw new Error("Failed to update booster settings");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["assessment_klasters"] });
      toast.success("Pengaturan Grade Booster diperbarui.");
    },
    onError: () => {
      toast.error("Gagal memperbarui Grade Booster.");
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

  return (
    <div style={{ width: "100%" }}>
      <PageHero
        title="Daftar Modul Asesmen"
        subtitle="Kelola bank soal dan tes keahlian untuk mahasiswa RPL."
      />

      <div className="md-card" style={{ overflow: "hidden", borderRadius: 14 }}>
        <div
          style={{
            padding: "18px 20px",
            borderBottom: "1px solid var(--md-outline-variant)",
          }}
        >
          <h2 style={{ fontSize: 15.5, fontWeight: 700, color: "var(--md-on-surface)", margin: 0 }}>
            Modul Klaster
          </h2>
          <p style={{ margin: "3px 0 0 0", fontSize: 12.5, color: "var(--md-on-surface-variant)" }}>
            Daftar ini memuat klaster rumpun ilmu yang otomatis bertindak sebagai modul asesmen / LMS.
          </p>
        </div>

        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 800 }}>
            <thead>
              <tr style={{ background: "var(--md-surface-2)", borderBottom: "1px solid var(--md-outline-variant)" }}>
                {["Judul Klaster Modul", "Statistik LMS", "Aksi"].map((heading) => (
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
                    Memuat data...
                  </td>
                </tr>
              ) : modules.length === 0 ? (
                <tr>
                  <td colSpan={3} style={{ padding: 32, textAlign: "center", color: "var(--md-on-surface-variant)" }}>
                    Belum ada klaster. Buat klaster di menu Kurikulum &gt; Rumpun Ilmu.
                  </td>
                </tr>
              ) : (
                modules.map((module) => (
                  <tr
                    key={module.id}
                    className="account-table-row"
                    style={{ borderBottom: "1px solid var(--md-outline-variant)" }}
                  >
                    <td style={{ padding: "16px 18px" }}>
                      <strong style={{ display: "block", color: "var(--md-on-surface)", fontSize: 14, lineHeight: 1.3 }}>
                        {module.namaKlaster}
                      </strong>
                      <span style={{ display: "block", marginTop: 3, color: "var(--md-on-surface-variant)", fontSize: 12.5 }}>
                        {module.deskripsi || "Tidak ada deskripsi rumpun ilmu"}
                      </span>
                    </td>
                    <td style={{ padding: "16px 18px", maxWidth: 320 }}>
                      <div style={{ display: "flex", flexWrap: "wrap", gap: 6, fontSize: 11, fontWeight: 700 }}>
                        <span style={{ color: "var(--md-on-surface)", background: "var(--md-surface-2)", padding: "3px 8px", borderRadius: 6 }}>
                          {module.matkulCount || 0} Matkul
                        </span>
                        <span style={{ color: "var(--md-on-primary-container)", background: "var(--md-primary-container)", padding: "3px 8px", borderRadius: 6 }}>
                          {module.videoCount || 0} Video
                        </span>
                        <span style={{ color: "var(--md-warning)", background: "var(--md-warning-container)", padding: "3px 8px", borderRadius: 6 }}>
                          {module.pretestCount || 0} Pretest
                        </span>
                        <span style={{ color: "var(--md-success)", background: "var(--md-success-container)", padding: "3px 8px", borderRadius: 6 }}>
                          {module.soalCount || 0} Ujian Final
                        </span>
                      </div>
                    </td>
                    <td style={{ padding: "16px 18px", textAlign: "right" }}>
                      <div style={{ display: "flex", flexDirection: "column", gap: 10, alignItems: "flex-end" }}>
                        <div style={{ display: "flex", gap: 14, alignItems: "center" }}>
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
                          <div style={{ width: 1, height: 14, background: "var(--md-outline-variant)" }} />
                          <ToggleSwitch
                            label="Grade Booster"
                            checked={module.gradeBooster || false}
                            activeColor="var(--md-primary)"
                            onToggle={(val, done, revert) => {
                              toggleBoosterMutation.mutate(
                                { id: module.id, gradeBooster: val },
                                { onSettled: done, onError: revert }
                              );
                            }}
                          />
                        </div>
                        <Link
                          href={`/dashboard/admin/lms/${module.id}`}
                          className="reksa-btn reksa-btn-secondary"
                          style={{ minHeight: 32, padding: "0 12px", fontSize: 12 }}
                        >
                          Edit Klaster & Soal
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
