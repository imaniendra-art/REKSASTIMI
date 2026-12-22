"use client";

import { CustomInput, CustomSelect } from "@/components/dashboard/CustomSelect";
import type { ApplicantListResponse } from "./types";

type FiltersProps = {
  q: string;
  setQ: (value: string) => void;
  period: string;
  setPeriod: (value: string) => void;
  statusRpl: string;
  setStatusRpl: (value: string) => void;
  resetToFirstPage: (cb: () => void) => void;
  data?: ApplicantListResponse;
};

export function ApplicantListFilters({
  q,
  setQ,
  period,
  setPeriod,
  statusRpl,
  setStatusRpl,
  resetToFirstPage,
  data,
}: FiltersProps) {
  const periodOptions = [
    { value: "", label: "Semua Periode" },
    ...(data?.filters.periods.map((item) => ({ value: item, label: item })) ?? []),
  ];
  const statusOptions = [
    { value: "", label: "Semua Status RPL" },
    ...(data?.filters.statuses.map((item) => ({
      value: item,
      label: item.replace(/_/g, " ").replace("ASESOR", "PENILAI"),
    })) ?? []),
  ];

  return (
    <div
      className="md-card"
      style={{
        padding: 12,
        marginBottom: 16,
        borderRadius: 14,
        display: "grid",
        gap: 10,
        gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 220px), 1fr))",
        alignItems: "stretch",
      }}
    >
      <CustomInput
        label="Pencarian"
        value={q}
        onChange={(value) => resetToFirstPage(() => setQ(value))}
        placeholder="Nama, NIK, email, atau no. pendaftar..."
      />

      <CustomSelect
        label="Periode"
        value={period}
        options={periodOptions}
        onChange={(value) => resetToFirstPage(() => setPeriod(value))}
      />

      <CustomSelect
        label="Status"
        value={statusRpl}
        options={statusOptions}
        onChange={(value) => resetToFirstPage(() => setStatusRpl(value))}
      />
    </div>
  );
}
