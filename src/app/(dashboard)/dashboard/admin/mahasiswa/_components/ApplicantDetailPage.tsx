"use client";

import { useFeedback } from "@/components/dashboard/FeedbackProvider";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ApplicantForm } from "./ApplicantForm";
import { StatusBadge } from "./StatusBadge";
import type { Applicant } from "./types";

const tabs = [
  { id: "profil", label: "Profil" },
  { id: "cv", label: "Riwayat / CV" },
  { id: "dokumen", label: "Dokumen" },
  { id: "pembayaran", label: "Pembayaran" },
  { id: "f02", label: "F02" },
  { id: "f03", label: "F03 / Portofolio" },
  { id: "asesmen", label: "Asesmen" },
  { id: "hasil", label: "Hasil Konversi" },
  { id: "cetak", label: "Cetak" },
];

const buttonStyle = {
  border: 0,
  borderRadius: 999,
  padding: "11px 16px",
  background: "var(--md-primary)",
  color: "#fff",
  fontSize: 12,
  fontWeight: 900,
  textTransform: "uppercase",
  whiteSpace: "nowrap",
} as const;

async function fetchApplicant(id: string) {
  const response = await fetch(`/api/admin/mahasiswa/${id}`);
  const body = await response.json();
  if (!response.ok) throw new Error(body.message ?? "Gagal memuat detail mahasiswa.");
  return body.data as Applicant;
}

export function ApplicantDetailPage({ id }: { id: string }) {
  const { toast } = useFeedback();
  const queryClient = useQueryClient();
  const searchParams = useSearchParams();
  const [activeTab, setActiveTab] = useState(searchParams.get("tab") ?? "profil");
  const [editing, setEditing] = useState(searchParams.get("edit") === "1");

  const { data, isLoading, error } = useQuery({
    queryKey: ["admin-mahasiswa-detail", id],
    queryFn: () => fetchApplicant(id),
  });

  const updateMutation = useMutation({
    mutationFn: async (formData: FormData) => {
      const response = await fetch(`/api/admin/mahasiswa/${id}`, { method: "PATCH", body: formData });
      const body = await response.json();
      if (!response.ok) throw new Error(body.message ?? "Gagal menyimpan perubahan.");
      return body.data as Applicant;
    },
    onSuccess: async () => {
      setEditing(false);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["admin-mahasiswa-detail", id] }),
        queryClient.invalidateQueries({ queryKey: ["admin-mahasiswa"] }),
      ]);
    },
  });

  if (isLoading) {
    return (
      <div className="md-card" style={{ padding: 28, fontWeight: 800, color: "var(--md-on-surface-variant)" }}>
        Memuat detail mahasiswa...
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="md-card" style={{ padding: 28, color: "#991b1b", fontWeight: 900 }}>
        {error?.message ?? "Data tidak ditemukan."}
      </div>
    );
  }

  const summary = [
    ["No. Registrasi", data.registrationNumber || data.nim || "-"],
    ["Username", `@${data.username}`],
    ["Periode", data.periodName || "-"],
    ["Program", data.program || "-"],
  ];

  return (
    <section style={{ width: "100%" }}>
      <div
        className="md-card"
        style={{
          padding: "20px 22px",
          marginBottom: 16,
          borderRadius: 12,
        }}
      >
        <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
          <div style={{ minWidth: 0 }}>
            <h1 style={{ fontSize: "clamp(20px, 2.2vw, 24px)", lineHeight: 1.25, fontWeight: 700, margin: "0 0 10px 0", color: "var(--md-on-surface)" }}>
              {data.name}
            </h1>
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge value={data.statusRpl} />
              <span
                style={{
                  borderRadius: 6,
                  padding: "3px 9px",
                  background: data.userStatus === "aktif" ? "var(--md-success-container)" : "var(--md-error-container)",
                  color: data.userStatus === "aktif" ? "var(--md-success)" : "var(--md-error)",
                  fontSize: 10.5,
                  fontWeight: 700,
                }}
              >
                {data.userStatus === "aktif" ? "AKUN AKTIF" : "AKUN NONAKTIF"}
              </span>
            </div>
          </div>

          <button className="reksa-btn reksa-btn-primary" onClick={() => setEditing((value) => !value)} type="button">
            {editing ? "Tutup Edit" : "Edit Biodata Dasar"}
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4" style={{ marginTop: 18 }}>
          {summary.map(([label, value]) => (
            <div
              key={label}
              style={{
                borderRadius: 10,
                background: "var(--md-surface-2)",
                padding: "11px 14px",
                border: "1px solid var(--md-outline-variant)",
              }}
            >
              <p style={{ fontSize: 10.5, fontWeight: 600, textTransform: "uppercase", color: "var(--md-on-surface-variant)", margin: 0 }}>{label}</p>
              <p style={{ marginTop: 4, marginBottom: 0, fontSize: 13, fontWeight: 700, color: "var(--md-on-surface)", wordBreak: "break-word" }}>{value}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="md-card" style={{ padding: 8, marginBottom: 18, borderRadius: 12, overflowX: "auto" }}>
        <div style={{ display: "flex", gap: 6, minWidth: "max-content" }}>
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                type="button"
                className={active ? "reksa-btn reksa-btn-primary" : "reksa-btn reksa-btn-secondary"}
                style={{
                  minHeight: 34,
                  padding: "0 12px",
                  fontSize: 12,
                  borderColor: active ? "var(--md-primary)" : "transparent",
                  background: active ? "var(--md-primary)" : "transparent",
                }}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {editing ? (
        <div className="md-card" style={{ padding: 22, marginBottom: 18 }}>
          <div style={{ marginBottom: 18 }}>
            <h2 style={{ fontSize: 18, fontWeight: 900, color: "var(--md-on-surface)" }}>Edit Biodata Dasar</h2>
            <p style={{ marginTop: 5, fontSize: 12, fontWeight: 700, color: "var(--md-on-surface-variant)" }}>
              Perbarui identitas utama, kontak, periode, dan status proses RPL.
            </p>
          </div>
          <ApplicantForm
            applicant={data}
            mode="edit"
            onCancel={() => setEditing(false)}
            onSubmit={async (formData) => {
              await updateMutation.mutateAsync(formData);
            }}
            submitting={updateMutation.isPending}
          />
          {updateMutation.error ? <p style={{ marginTop: 12, color: "#991b1b", fontSize: 13, fontWeight: 900 }}>{updateMutation.error.message}</p> : null}
        </div>
      ) : null}

      <div className="md-card" style={{ padding: 22 }}>
        {activeTab === "profil" ? <ProfileTab applicant={data} /> : null}
        {activeTab === "cv" ? <CVTab applicant={data} /> : null}
        {activeTab === "dokumen" ? <DocumentsTab applicant={data} /> : null}
        {activeTab !== "profil" && activeTab !== "cv" && activeTab !== "dokumen" ? <PlaceholderTab title={tabs.find((tab) => tab.id === activeTab)?.label ?? "Modul"} /> : null}
      </div>
    </section>
  );
}

function ProfileTab({ applicant }: { applicant: Applicant }) {
  return (
    <div className="grid gap-4 xl:grid-cols-2">
      <InfoCard
        title="Identitas Utama"
        rows={[
          ["Nama Lengkap", applicant.name],
          ["Username", applicant.username],
          ["NIK", applicant.identity?.nik || "-"],
          ["No. Pendaftar", applicant.registrationNumber || "-"],
          ["NIM", applicant.nim || "-"],
          ["Tempat, Tgl Lahir", `${applicant.identity?.placeOfBirth || "-"}, ${applicant.identity?.dateOfBirth ? applicant.identity.dateOfBirth.slice(0, 10) : "-"}`],
        ]}
      />
      <InfoCard
        title="Kontak & Akademik"
        rows={[
          ["Email", applicant.email || applicant.contact?.email || "-"],
          ["WhatsApp / HP", applicant.contact?.phone || "-"],
          ["Alamat", applicant.contact?.address || "-"],
          ["Periode", applicant.periodName || "-"],
          ["Program Studi", applicant.program || "-"],
          ["Konsentrasi", applicant.concentration || "-"],
        ]}
      />
      <InfoCard
        title="Progres Sistem"
        rows={[
          ["Pembayaran", applicant.progress?.paymentStatus || "-"],
          ["F02", applicant.progress?.f02Status || "-"],
          ["F03", applicant.progress?.f03Status || "-"],
          ["Asesmen", applicant.progress?.assessmentStatus || "-"],
          ["Hasil", applicant.progress?.resultStatus || "-"],
          ["Status RPL", applicant.statusRpl || "-"],
        ]}
      />
    </div>
  );
}

function CVTab({ applicant }: { applicant: Applicant }) {
  const cv = applicant.cv || {};
  const currentWork = (cv.currentWork || applicant.work || {}) as Record<string, any>;
  const formalEducation = asRows(cv.formalEducation);
  const workExperience = asRows(cv.workExperience);
  const trainings = asRows(cv.trainings?.length ? cv.trainings : cv.nonFormalEducation);
  const conferences = asRows(cv.conferences);
  const achievements = asRows(cv.achievements);
  const organizations = asRows(cv.organizations);

  return (
    <div style={{ display: "grid", gap: 18 }}>
      <InfoCard
        title="Identitas Pekerjaan Saat Ini"
        rows={[
          ["Status Pernikahan", text(currentWork.maritalStatus)],
          ["Status Pekerjaan", text(currentWork.employmentStatus)],
          ["Institusi / Perusahaan", text(currentWork.institution)],
          ["Jabatan", text(currentWork.position)],
          ["Alamat Kantor", text(currentWork.officeAddress)],
          ["Telepon Kantor", text(currentWork.officePhone)],
          ["Email Kantor", text(currentWork.officeEmail)],
        ]}
      />

      <div className="grid gap-4 xl:grid-cols-2">
        <DataSection
          title="Riwayat Pendidikan"
          emptyText="Belum ada riwayat pendidikan."
          rows={formalEducation}
          columns={[
            ["Jenjang", "level"],
            ["Sekolah / Kampus", "institution"],
            ["Jurusan", "major"],
            ["Tahun Lulus", "graduationYear"],
          ]}
        />
        <DataSection
          title="Riwayat Pekerjaan"
          emptyText="Belum ada riwayat pekerjaan."
          rows={workExperience}
          columns={[
            ["Perusahaan / Institusi", "company"],
            ["Alamat", "companyAddress"],
            ["Jabatan", "position"],
            ["Masuk", "startDate", "startYear"],
            ["Keluar", "endDate", "endYear"],
            ["Uraian Tugas", "description"],
          ]}
        />
        <DataSection
          title="Pelatihan"
          emptyText="Belum ada data pelatihan."
          rows={trainings}
          columns={[
            ["Nama Pelatihan", "name"],
            ["Penyelenggara", "organizer"],
            ["Tahun", "year"],
          ]}
        />
        <DataSection
          title="Konferensi / Seminar"
          emptyText="Belum ada data konferensi atau seminar."
          rows={conferences}
          columns={[
            ["Kegiatan", "title"],
            ["Penyelenggara", "organizer"],
            ["Tahun", "year"],
            ["Status", "status"],
          ]}
        />
        <DataSection
          title="Penghargaan"
          emptyText="Belum ada data penghargaan."
          rows={achievements}
          columns={[
            ["Penghargaan", "name"],
            ["Pemberi", "issuer"],
            ["Tahun", "year"],
          ]}
        />
        <DataSection
          title="Organisasi"
          emptyText="Belum ada data organisasi."
          rows={organizations}
          columns={[
            ["Organisasi", "name"],
            ["Jabatan", "position"],
            ["Tahun Mulai", "startYear"],
            ["Tahun Selesai", "endYear"],
          ]}
        />
      </div>
    </div>
  );
}

function DocumentsTab({ applicant }: { applicant: Applicant }) {
  const docTypes = ["ktp", "kk", "akta", "ijazah", "pendukung", "ttd"];
  const docLabels: Record<string, string> = {
    ktp: "KTP Asli",
    kk: "Kartu Keluarga (KK)",
    akta: "Akta Kelahiran",
    ijazah: "Ijazah SMA/Sederajat",
    pendukung: "Dok. Pendukung Lainnya",
    ttd: "Tanda Tangan Digital",
  };

  return (
    <div>
      <SectionTitle title="Dokumen Pendaftar" subtitle="Ringkasan dokumen yang telah diunggah oleh mahasiswa." />
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {docTypes.map((type) => {
          const found = applicant.documents.find((doc) => doc.type === type);
          return (
            <div className="md-card" style={{ padding: 16, background: "var(--md-surface-2)", boxShadow: "none", borderRadius: 12 }} key={type}>
              <p style={{ fontSize: 12, fontWeight: 700, textTransform: "uppercase", color: "var(--md-on-surface)", margin: 0 }}>{docLabels[type] || type}</p>
              <p style={{ marginTop: 6, fontSize: 12.5, lineHeight: 1.5, fontWeight: 500, color: "var(--md-on-surface-variant)", wordBreak: "break-all" }}>
                {found?.fileName ?? "Belum ada dokumen."}
              </p>
              <div style={{ marginTop: 10, display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                <StatusBadge value={found ? found.validationStatus?.toUpperCase() ?? "MENUNGGU" : "BELUM"} />
                {found?.fileUrl && (
                  <a
                    href={found.fileUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="reksa-btn reksa-btn-secondary"
                    style={{ minHeight: 28, padding: "0 10px", fontSize: 11.5 }}
                  >
                    Lihat File
                  </a>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function DataSection({
  title,
  emptyText,
  rows,
  columns,
}: {
  title: string;
  emptyText: string;
  rows: Array<Record<string, any>>;
  columns: Array<[string, string, string?]>;
}) {
  return (
    <div style={{ border: "1px solid var(--md-outline-variant)", borderRadius: 14, padding: 18, background: "var(--md-surface-1)" }}>
      <SectionTitle title={title} />
      {rows.length ? (
        <div style={{ display: "grid", gap: 12 }}>
          {rows.map((row, index) => (
            <div key={index} style={{ border: "1px solid var(--md-outline-variant)", borderRadius: 12, padding: 14, background: "var(--md-surface-2)" }}>
              <p style={{ marginBottom: 10, fontSize: 11, fontWeight: 700, color: "var(--md-primary)", textTransform: "uppercase" }}>
                Data {index + 1}
              </p>
              <dl style={{ display: "grid", gap: 9 }}>
                {columns.map(([label, key, fallbackKey]) => (
                  <div key={`${label}-${key}`} style={{ display: "grid", gap: 4 }}>
                    <dt style={{ fontSize: 10.5, fontWeight: 600, textTransform: "uppercase", color: "var(--md-on-surface-variant)" }}>{label}</dt>
                    <dd style={{ fontSize: 13, fontWeight: 600, color: "var(--md-on-surface)", lineHeight: 1.5, wordBreak: "break-word" }}>
                      {text(row[key] || (fallbackKey ? row[fallbackKey] : ""))}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          ))}
        </div>
      ) : (
        <p style={{ borderRadius: 12, background: "var(--md-surface-2)", border: "1px dashed var(--md-outline)", padding: 16, fontSize: 13, fontWeight: 500, color: "var(--md-on-surface-variant)" }}>
          {emptyText}
        </p>
      )}
    </div>
  );
}

function PlaceholderTab({ title }: { title: string }) {
  return (
    <div style={{ padding: "34px 18px", textAlign: "center" }}>
      <p style={{ fontSize: 11, fontWeight: 900, textTransform: "uppercase", letterSpacing: "0.12em", color: "var(--md-primary)" }}>
        Modul Detail
      </p>
      <h2 style={{ marginTop: 10, fontSize: 24, fontWeight: 900, color: "var(--md-on-surface)" }}>{title}</h2>
      <p style={{ margin: "10px auto 0", maxWidth: 560, fontSize: 13, lineHeight: 1.7, fontWeight: 700, color: "var(--md-on-surface-variant)" }}>
        Struktur tab sudah disiapkan mengikuti alur REKSA. Konten detail modul ini akan mengikuti tahap pengembangan Manajemen Mahasiswa.
      </p>
    </div>
  );
}

function asRows(value: unknown) {
  return Array.isArray(value)
    ? value.filter((row) => row && typeof row === "object" && Object.values(row).some((item) => String(item ?? "").trim())) as Array<Record<string, any>>
    : [];
}

function text(value: unknown) {
  const clean = String(value ?? "").trim();
  return clean || "-";
}

function InfoCard({ title, rows }: { title: string; rows: Array<[string, string]> }) {
  return (
    <div style={{ border: "1px solid var(--md-outline-variant)", borderRadius: 14, padding: 18, background: "var(--md-surface-1)" }}>
      <SectionTitle title={title} />
      <dl style={{ display: "grid", gap: 10 }}>
        {rows.map(([label, value]) => (
          <div
            key={label}
            style={{
              display: "grid",
              gridTemplateColumns: "minmax(130px, 180px) 1fr",
              gap: 12,
              padding: "10px 0",
              borderBottom: "1px solid var(--md-outline-variant)",
            }}
          >
            <dt style={{ fontSize: 11, fontWeight: 900, textTransform: "uppercase", color: "var(--md-on-surface-variant)" }}>{label}</dt>
            <dd style={{ fontSize: 13, fontWeight: 800, color: "var(--md-on-surface)", wordBreak: "break-word" }}>{value || "-"}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

function SectionTitle({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div style={{ marginBottom: 16 }}>
      <h2 style={{ fontSize: 15, fontWeight: 900, color: "var(--md-on-surface)" }}>{title}</h2>
      {subtitle ? <p style={{ marginTop: 5, fontSize: 12, fontWeight: 700, color: "var(--md-on-surface-variant)" }}>{subtitle}</p> : null}
    </div>
  );
}
