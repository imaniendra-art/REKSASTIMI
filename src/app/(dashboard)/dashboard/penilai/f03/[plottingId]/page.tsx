"use client";

import { useEffect, useState, use } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { AlertNotice, PageHero } from "@/components/dashboard/UIComponents";
import { useFeedback } from "@/components/dashboard/FeedbackProvider";
import { IconAlertTriangle, IconChevronLeft, IconClose, IconInfo, IconLock } from "@/components/dashboard/DashboardIcons";
import { JENIS_BUKTI_F03 } from "@/lib/f03";

type CourseF03Data = {
  matkulId: string;
  kode: string;
  nama: string;
  sks: number;
  deskripsiMatkul: string;
  cplCpmk: string;
  f03EvaluasiId: string | null;
  tingkatKemampuan: string | null;
  jenisBukti: number[];
  buktiFileUrl: string | null;
  revisionStatus?: "NONE" | "NEED_REVISION";
  revisionReason?: string;
  revisionRequestedAt?: string | null;
  statusValidasi: string[];
  nilaiHuruf: string | null;
  catatanPenilai: string | null;
  tanggalPenilaian: string;
  waktuPenilaian: string;
  lokasiPenilaian: string;
  penilai1: string;
  penilai2: string;
  status: "Belum Dinilai" | "Sebagian" | "Sudah Dinilai";
};

type KonfirmasiInfo = {
  status: "Belum Dikonfirmasi" | "Dikonfirmasi" | "Dikembalikan";
  catatanAdmin: string;
  confirmedAt: string | null;
};

type DetailData = {
  plotting: any;
  student: { id: string; name: string; username: string; concentration?: string };
  klaster: { id: string; name: string };
  konfirmasi: KonfirmasiInfo | null;
  adminOverride?: boolean;
  isLocked: boolean;
  courses: CourseF03Data[];
};

type EvalEntry = {
  vatm: string[];
  nilaiHuruf: string;
  catatanPenilai: string;
  tanggalPenilaian: string;
  waktuPenilaian: string;
  lokasiPenilaian: string;
  penilai1: string;
  penilai2: string;
};

// Skala nilai resmi STIMI YAPMI Makassar
const GRADE_TO_SCORE: Record<string, string> = {
  A: "90",
  "A-": "85",
  "B+": "80",
  B: "75",
  "B-": "70",
  "C+": "65",
  C: "60",
  D: "50",
  E: "40",
};

const AUTO_NOTE_PREFIX = "Berdasarkan bukti yang dilampirkan dan wawancara yang dilakukan maka mahasiswa diberi nilai ";

function buildInitialEvals(detail: DetailData): Record<string, EvalEntry> {
  const initialEvals: Record<string, EvalEntry> = {};
  detail.courses.forEach((c) => {
    initialEvals[c.matkulId] = {
      vatm: c.statusValidasi || [],
      nilaiHuruf: c.nilaiHuruf || "",
      catatanPenilai: c.catatanPenilai || "",
      tanggalPenilaian: c.tanggalPenilaian || "",
      waktuPenilaian: c.waktuPenilaian || "",
      lokasiPenilaian: c.lokasiPenilaian || "",
      penilai1: c.penilai1 || "",
      penilai2: c.penilai2 || "",
    };
  });
  return initialEvals;
}

export default function PenilaiF03DetailPage({ params }: { params: Promise<{ plottingId: string }> }) {
  const { plottingId } = use(params);
  const queryClient = useQueryClient();
  const { toast } = useFeedback();

  const [saving, setSaving] = useState(false);
  const [evaluations, setEvaluations] = useState<Record<string, EvalEntry>>({});
  const [openBuktiInfoId, setOpenBuktiInfoId] = useState<string | null>(null);
  const [returnTarget, setReturnTarget] = useState<CourseF03Data | null>(null);
  const [returnReason, setReturnReason] = useState("");
  const [returnAll, setReturnAll] = useState(false);
  const [returning, setReturning] = useState(false);

  const QUICK_RETURN_REASONS = [
    "Link Google Drive terkunci (minta akses). Ubah akses menjadi \"Siapa saja yang memiliki link (Pelihat)\".",
    "Link bukti tidak valid atau file tidak dapat dibuka / rusak.",
    "Bukti portofolio kurang relevan dengan mata kuliah ini, mohon lengkapi dokumen pendukung.",
  ];

  const handleOpenReturn = (course: CourseF03Data) => {
    setReturnTarget(course);
    setReturnReason(course.revisionReason || QUICK_RETURN_REASONS[0]);
    setReturnAll(false);
  };

  const handleSubmitReturn = async () => {
    if (!returnTarget) return;
    if (!returnReason.trim()) {
      toast.warning("Alasan pengembalian bukti wajib diisi.");
      return;
    }

    setReturning(true);
    try {
      const res = await fetch(`/api/penilai/f03/${plottingId}/kembalikan-bukti`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          f03EvaluasiId: returnTarget.f03EvaluasiId,
          applyToAll: returnAll,
          reason: returnReason.trim(),
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message || "Gagal mengembalikan bukti.");

      toast.success(json.message || "Permintaan perbaikan bukti dikirim ke mahasiswa.");
      setReturnTarget(null);
      setReturnReason("");
      setReturnAll(false);
      await Promise.all([
        refetch(),
        queryClient.invalidateQueries({ queryKey: ["penilai_dashboard"] }),
      ]);
    } catch (err: any) {
      toast.error(err.message || "Gagal mengembalikan bukti.");
    } finally {
      setReturning(false);
    }
  };

  useEffect(() => {
    if (!openBuktiInfoId) return;
    const handleOutside = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target?.closest("[data-bukti-info]")) {
        setOpenBuktiInfoId(null);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [openBuktiInfoId]);

  const {
    data,
    isLoading: loading,
    error: queryError,
    refetch,
  } = useQuery({
    queryKey: ["penilai_f03_detail", plottingId],
    queryFn: async () => {
      const res = await fetch(`/api/penilai/f03/${plottingId}`);
      if (!res.ok) {
        if (res.status === 403) throw new Error("Akses ditolak: Ini bukan data plotting Anda.");
        throw new Error("Gagal mengambil data F03.");
      }
      const json = await res.json();
      return json.data as DetailData;
    },
  });

  useEffect(() => {
    if (data) {
      setEvaluations(buildInitialEvals(data));
    }
  }, [data]);

  const isLocked = Boolean(data?.isLocked);
  const adminOverride = Boolean(data?.adminOverride);
  const konfirmasi = data?.konfirmasi || null;
  const isConfirmed = konfirmasi?.status === "Dikonfirmasi";
  const isDikembalikan = konfirmasi?.status === "Dikembalikan";

  const syncScheduleToAll = (matkulId: string) => {
    if (isLocked) return;
    const source = evaluations[matkulId];
    if (!source) return;
    setEvaluations((prev) => {
      const next = { ...prev };
      for (const key in next) {
        if (key !== matkulId) {
          next[key] = {
            ...next[key],
            tanggalPenilaian: source.tanggalPenilaian,
            waktuPenilaian: source.waktuPenilaian,
            lokasiPenilaian: source.lokasiPenilaian,
            penilai1: source.penilai1,
            penilai2: source.penilai2,
          };
        }
      }
      return next;
    });
    toast.info("Jadwal & informasi penilai diterapkan ke seluruh mata kuliah.");
  };

  const handleVatmChange = (matkulId: string, letter: string, checked: boolean) => {
    if (isLocked) return;
    setEvaluations((prev) => {
      const current = prev[matkulId]?.vatm || [];
      const updated = checked ? [...new Set([...current, letter])] : current.filter((l) => l !== letter);
      return { ...prev, [matkulId]: { ...prev[matkulId], vatm: updated } };
    });
  };

  const handleSelectAllVatm = (matkulId: string) => {
    if (isLocked) return;
    setEvaluations((prev) => ({
      ...prev,
      [matkulId]: { ...prev[matkulId], vatm: ["V", "A", "T", "M"] },
    }));
  };

  const handleNilaiChange = (matkulId: string, value: string) => {
    if (isLocked) return;
    const autoCatatan = value
      ? `${AUTO_NOTE_PREFIX}${GRADE_TO_SCORE[value]} (${value})`
      : "";
    setEvaluations((prev) => {
      const existing = prev[matkulId].catatanPenilai;
      const shouldReplaceNote = !existing.trim() || existing.startsWith(AUTO_NOTE_PREFIX);
      return {
        ...prev,
        [matkulId]: {
          ...prev[matkulId],
          nilaiHuruf: value,
          catatanPenilai: shouldReplaceNote ? autoCatatan : existing,
        },
      };
    });
  };

  const handleFieldChange = (matkulId: string, field: keyof EvalEntry, value: string) => {
    if (isLocked) return;
    setEvaluations((prev) => ({
      ...prev,
      [matkulId]: { ...prev[matkulId], [field]: value },
    }));
  };

  const handleReset = () => {
    if (!data) return;
    setEvaluations(buildInitialEvals(data));
    toast.info("Perubahan lokal direset ke data tersimpan.");
  };

  const handleSave = async () => {
    if (!data || isLocked) return;

    setSaving(true);
    try {
      const entries = [];
      for (const c of data.courses) {
        if (!c.f03EvaluasiId) continue;
        const ev = evaluations[c.matkulId];
        if (!ev) continue;

        const hasRating = ev.vatm.length > 0 || Boolean(ev.nilaiHuruf);
        const hasNote = Boolean(ev.catatanPenilai.trim());

        if (!hasRating && !hasNote) continue;

        if (hasRating && !hasNote) {
          throw new Error(`Catatan / Justifikasi Penilai untuk mata kuliah ${c.nama} wajib diisi.`);
        }

        entries.push({
          f03EvaluasiId: c.f03EvaluasiId,
          courseId: c.matkulId,
          vatm: ev.vatm,
          nilaiHuruf: ev.nilaiHuruf,
          catatanPenilai: ev.catatanPenilai.trim(),
          tanggalPenilaian: ev.tanggalPenilaian,
          waktuPenilaian: ev.waktuPenilaian,
          lokasiPenilaian: ev.lokasiPenilaian,
          penilai1: ev.penilai1,
          penilai2: ev.penilai2,
        });
      }

      if (entries.length === 0) {
        throw new Error("Belum ada penilaian mata kuliah yang diisi untuk disimpan.");
      }

      const res = await fetch(`/api/penilai/f03/${plottingId}/nilai`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ entries }),
      });

      const json = await res.json();
      if (!res.ok) throw new Error(json.message || "Gagal menyimpan penilaian.");

      toast.success(json.message || "Penilaian berhasil disimpan.");
      await Promise.all([
        refetch(),
        queryClient.invalidateQueries({ queryKey: ["penilai_dashboard"] }),
        queryClient.invalidateQueries({ queryKey: ["penilai_riwayat"] }),
      ]);
    } catch (err: any) {
      toast.error(err.message || "Terjadi kesalahan saat menyimpan penilaian.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="md-card" style={{ padding: 40, textAlign: "center", color: "var(--md-on-surface-variant)" }}>
        Memuat detail penilaian F03...
      </div>
    );
  }

  if (queryError && !data) {
    return (
      <div style={{ width: "100%" }}>
        <AlertNotice
          tone="error"
          title="Gagal Membuka Penilaian"
          message={queryError instanceof Error ? queryError.message : "Data tidak ditemukan."}
        />
        <Link
          href="/dashboard/penilai"
          className="reksa-btn reksa-btn-secondary"
          style={{ textDecoration: "none", display: "inline-flex", alignItems: "center", gap: 6 }}
        >
          <IconChevronLeft size={14} />
          <span>Kembali ke Dashboard</span>
        </Link>
      </div>
    );
  }

  if (!data) return null;

  const totalMatkul = data.courses.length;
  const sudahDinilai = data.courses.filter((c) => c.status === "Sudah Dinilai").length;
  const belumDinilai = totalMatkul - sudahDinilai;

  const statusBadge =
    konfirmasi?.status === "Dikonfirmasi"
      ? "Dikonfirmasi Admin"
      : konfirmasi?.status === "Dikembalikan"
      ? "Perlu Revisi"
      : undefined;

  const statusTone =
    konfirmasi?.status === "Dikonfirmasi"
      ? "success"
      : konfirmasi?.status === "Dikembalikan"
      ? "danger"
      : "warning";

  const fieldStyle: React.CSSProperties = {
    width: "100%",
    padding: "7px 10px",
    borderRadius: 8,
    border: "1px solid var(--md-outline-variant)",
    background: isLocked ? "var(--md-surface-2)" : "var(--md-surface-1)",
    color: "var(--md-on-surface)",
    fontSize: 12.5,
    outline: "none",
    opacity: isLocked ? 0.78 : 1,
  };

  return (
    <div style={{ width: "100%" }}>
      <PageHero
        title="Penilaian F03"
        subtitle="Verifikasi bukti portofolio mahasiswa (VATM) dan berikan nilai huruf sesuai skala resmi STIMI YAPMI."
        tone={statusTone}
        badgeText={statusBadge}
        rightContent={
          <Link
            href="/dashboard/penilai"
            className="reksa-btn reksa-btn-secondary"
            style={{ minHeight: 36, padding: "0 14px", fontSize: 12.5, textDecoration: "none", display: "inline-flex", alignItems: "center", gap: 6 }}
          >
            <IconChevronLeft size={14} />
            <span>Kembali ke Dashboard</span>
          </Link>
        }
      />

      {isDikembalikan && (
        <AlertNotice
          tone="error"
          title="Penilaian Dikembalikan oleh Admin untuk Direvisi"
          message={
            <div>
              <div>{konfirmasi?.catatanAdmin || "Mohon tinjau ulang validasi VATM, nilai huruf, dan catatan justifikasi pada mata kuliah di klaster ini."}</div>
              {konfirmasi?.confirmedAt && (
                <div style={{ fontSize: 11.5, marginTop: 4, opacity: 0.85 }}>
                  Dikembalikan pada: {new Date(konfirmasi.confirmedAt).toLocaleString("id-ID")}
                </div>
              )}
            </div>
          }
        />
      )}

      {isConfirmed && adminOverride && !isLocked && (
        <AlertNotice
          tone="warning"
          title="Mode Perbaikan Admin Aktif"
          message={
            <div>
              Penilaian klaster ini sudah <strong>Dikonfirmasi</strong> dan terkunci bagi penilai biasa. Karena Anda masuk dari Super Admin, perubahan yang Anda simpan akan langsung memperbarui hasil penilaian tanpa perlu membuka kunci terlebih dahulu.
              {konfirmasi?.confirmedAt ? ` (Dikonfirmasi pada ${new Date(konfirmasi.confirmedAt).toLocaleString("id-ID")})` : ""}
            </div>
          }
        />
      )}

      {isLocked && (
        <AlertNotice
          tone="success"
          title="Penilaian Telah Dikonfirmasi & Terkunci"
          message={
            <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
              <IconLock size={14} />
              <span>
                Hasil penilaian klaster ini telah dikonfirmasi oleh admin sehingga bersifat hanya baca (read-only).
                {konfirmasi?.confirmedAt ? ` Dikonfirmasi pada ${new Date(konfirmasi.confirmedAt).toLocaleString("id-ID")}.` : ""}
              </span>
            </div>
          }
        />
      )}

      {/* Info Mahasiswa & Ringkasan Evaluasi */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4" style={{ marginBottom: 20 }}>
        <div className="md-card" style={{ padding: 20, borderRadius: 14 }}>
          <h3
            style={{
              fontSize: 14,
              fontWeight: 700,
              color: "var(--md-on-surface)",
              margin: 0,
              marginBottom: 14,
              paddingBottom: 10,
              borderBottom: "1px solid var(--md-outline-variant)",
            }}
          >
            Informasi Mahasiswa
          </h3>
          <div style={{ display: "grid", gridTemplateColumns: "130px 1fr", gap: 10, fontSize: 13 }}>
            <div style={{ color: "var(--md-on-surface-variant)", fontWeight: 600 }}>Nama</div>
            <div style={{ fontWeight: 700, color: "var(--md-on-surface)" }}>{data.student.name}</div>
            <div style={{ color: "var(--md-on-surface-variant)", fontWeight: 600 }}>NIM / Username</div>
            <div style={{ fontWeight: 700, color: "var(--md-on-surface)" }}>{data.student.username}</div>
            <div style={{ color: "var(--md-on-surface-variant)", fontWeight: 600 }}>Konsentrasi</div>
            <div style={{ fontWeight: 700, color: "var(--md-on-surface)" }}>{data.student.concentration || "Belum dipilih"}</div>
            <div style={{ color: "var(--md-on-surface-variant)", fontWeight: 600 }}>Klaster</div>
            <div style={{ fontWeight: 700, color: "var(--md-primary)" }}>{data.klaster.name}</div>
            <div style={{ color: "var(--md-on-surface-variant)", fontWeight: 600 }}>Jml Matkul RPL</div>
            <div style={{ fontWeight: 700, color: "var(--md-on-surface)" }}>{totalMatkul} Mata Kuliah</div>
          </div>
        </div>

        <div className="md-card" style={{ padding: 20, borderRadius: 14, background: "var(--md-surface-2)" }}>
          <h3
            style={{
              fontSize: 14,
              fontWeight: 700,
              color: "var(--md-on-surface)",
              margin: 0,
              marginBottom: 14,
              paddingBottom: 10,
              borderBottom: "1px solid var(--md-outline-variant)",
            }}
          >
            Ringkasan Evaluasi
          </h3>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 12 }}>
            <div
              style={{
                background: "var(--md-surface-1)",
                border: "1px solid var(--md-outline-variant)",
                borderRadius: 10,
                padding: "12px 14px",
              }}
            >
              <div style={{ fontSize: 11.5, color: "var(--md-on-surface-variant)", fontWeight: 600 }}>Total Matkul</div>
              <div style={{ fontSize: 24, fontWeight: 800, color: "var(--md-on-surface)", marginTop: 4 }}>{totalMatkul}</div>
            </div>
            <div
              style={{
                background: "var(--md-success-container)",
                border: "1px solid color-mix(in srgb, var(--md-success) 25%, transparent)",
                borderRadius: 10,
                padding: "12px 14px",
              }}
            >
              <div style={{ fontSize: 11.5, color: "var(--md-success)", fontWeight: 600 }}>Sudah Dinilai</div>
              <div style={{ fontSize: 24, fontWeight: 800, color: "var(--md-success)", marginTop: 4 }}>{sudahDinilai}</div>
            </div>
            <div
              style={{
                background: belumDinilai > 0 ? "var(--md-error-container)" : "var(--md-surface-1)",
                border: `1px solid ${belumDinilai > 0 ? "color-mix(in srgb, var(--md-error) 25%, transparent)" : "var(--md-outline-variant)"}`,
                borderRadius: 10,
                padding: "12px 14px",
              }}
            >
              <div style={{ fontSize: 11.5, color: belumDinilai > 0 ? "var(--md-error)" : "var(--md-on-surface-variant)", fontWeight: 600 }}>
                Belum Dinilai
              </div>
              <div style={{ fontSize: 24, fontWeight: 800, color: belumDinilai > 0 ? "var(--md-error)" : "var(--md-on-surface)", marginTop: 4 }}>
                {belumDinilai}
              </div>
            </div>
          </div>
          <p style={{ fontSize: 12, color: "var(--md-on-surface-variant)", margin: "12px 0 0", lineHeight: 1.5 }}>
            Anda dapat menyimpan penilaian secara bertahap (draft). Catatan wajib diisi hanya untuk mata kuliah yang sudah diberi nilai atau VATM.
          </p>
        </div>
      </div>

      {/* Daftar Mata Kuliah */}
      <h3 style={{ fontSize: 16, fontWeight: 700, color: "var(--md-on-surface)", margin: "0 0 14px" }}>
        Formulir Penilaian F03
      </h3>

      <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
        {data.courses.map((course, index) => {
          const evalState = evaluations[course.matkulId] || {
            vatm: [],
            nilaiHuruf: "",
            catatanPenilai: "",
            tanggalPenilaian: "",
            waktuPenilaian: "",
            lokasiPenilaian: "",
            penilai1: "",
            penilai2: "",
          };
          const hasF03 = course.f03EvaluasiId !== null;
          const courseStatusStyle: React.CSSProperties =
            course.status === "Sudah Dinilai"
              ? { background: "var(--md-success-container)", color: "var(--md-success)" }
              : course.status === "Sebagian"
              ? { background: "var(--md-warning-container)", color: "var(--md-warning)" }
              : { background: "var(--md-surface-2)", color: "var(--md-on-surface-variant)" };

          return (
            <div
              key={course.matkulId}
              className="md-card"
              style={{
                position: "relative",
                zIndex: openBuktiInfoId === course.matkulId ? 50 : undefined,
                padding: 18,
                borderRadius: 14,
                borderLeft: `4px solid ${hasF03 ? "var(--md-primary)" : "var(--md-outline)"}`,
              }}
            >
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                {/* KIRI: Informasi Mata Kuliah */}
                <div className="lg:col-span-4" style={{ minWidth: 0 }}>
                  <h5
                    style={{
                      fontSize: 11,
                      fontWeight: 700,
                      color: "var(--md-on-surface-variant)",
                      textTransform: "uppercase",
                      margin: "0 0 12px",
                      letterSpacing: "0.04em",
                    }}
                  >
                    Informasi Mata Kuliah
                  </h5>
                  <h4 style={{ fontSize: 14.5, fontWeight: 700, color: "var(--md-on-surface)", margin: "0 0 6px" }}>
                    {index + 1}. {course.nama}
                  </h4>
                  <span
                    style={{
                      display: "inline-block",
                      fontSize: 11,
                      fontWeight: 700,
                      padding: "2px 8px",
                      background: "var(--md-surface-2)",
                      borderRadius: 6,
                      color: "var(--md-on-surface-variant)",
                      marginBottom: 12,
                    }}
                  >
                    {course.kode} ({course.sks} SKS)
                  </span>

                  <div style={{ fontSize: 12, color: "var(--md-on-surface-variant)", lineHeight: 1.5 }}>
                    <div style={{ marginBottom: 8 }}>
                      <strong style={{ display: "block", color: "var(--md-on-surface)", marginBottom: 2 }}>Deskripsi:</strong>
                      {course.deskripsiMatkul}
                    </div>
                    <div>
                      <strong style={{ display: "block", color: "var(--md-on-surface)", marginBottom: 2 }}>CPL / CPMK:</strong>
                      <div style={{ whiteSpace: "pre-wrap" }}>{course.cplCpmk}</div>
                    </div>
                  </div>

                  {!hasF03 && (
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 6,
                        fontSize: 12,
                        color: "var(--md-error)",
                        fontWeight: 600,
                        marginTop: 14,
                        padding: "8px 10px",
                        background: "var(--md-error-container)",
                        borderRadius: 8,
                      }}
                    >
                      <IconAlertTriangle size={14} />
                      <span>Mahasiswa belum mensubmit data F03.</span>
                    </div>
                  )}

                  <div
                    style={{
                      ...courseStatusStyle,
                      marginTop: 14,
                      display: "inline-block",
                      padding: "4px 10px",
                      borderRadius: 6,
                      fontSize: 11.5,
                      fontWeight: 700,
                    }}
                  >
                    Status: {course.status}
                  </div>
                </div>

                {/* TENGAH: Isian Mahasiswa & VATM */}
                <div
                  className="lg:col-span-3"
                  style={{
                    background: "var(--md-surface-2)",
                    padding: 14,
                    borderRadius: 12,
                    minWidth: 0,
                  }}
                >
                  {hasF03 ? (
                    <>
                      <h5
                        style={{
                          fontSize: 11,
                          fontWeight: 700,
                          color: "var(--md-on-surface-variant)",
                          textTransform: "uppercase",
                          margin: "0 0 12px",
                          letterSpacing: "0.04em",
                        }}
                      >
                        Isian Mahasiswa
                      </h5>
                      <div style={{ marginBottom: 10 }}>
                        <div style={{ fontSize: 11, color: "var(--md-on-surface-variant)", fontWeight: 600, marginBottom: 2 }}>
                          Tingkat Kemampuan
                        </div>
                        <div style={{ fontSize: 13, fontWeight: 700, color: "var(--md-on-surface)" }}>
                          {course.tingkatKemampuan || "-"}
                        </div>
                      </div>
                      <div style={{ marginBottom: 10, position: "relative" }} data-bukti-info>
                        <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 2 }}>
                          <span style={{ fontSize: 11, color: "var(--md-on-surface-variant)", fontWeight: 600 }}>
                            Jenis Bukti (ID)
                          </span>
                          <button
                            type="button"
                            onClick={() => setOpenBuktiInfoId((prev) => (prev === course.matkulId ? null : course.matkulId))}
                            aria-label="Lihat keterangan kode jenis bukti"
                            title="Lihat keterangan kode 1–15"
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              justifyContent: "center",
                              width: 18,
                              height: 18,
                              padding: 0,
                              borderRadius: "50%",
                              border: "none",
                              background: openBuktiInfoId === course.matkulId ? "var(--md-primary)" : "var(--md-primary-container)",
                              color: openBuktiInfoId === course.matkulId ? "var(--md-on-primary)" : "var(--md-primary)",
                              cursor: "pointer",
                              flexShrink: 0,
                            }}
                          >
                            <IconInfo size={12} />
                          </button>
                        </div>
                        <div style={{ fontSize: 13, fontWeight: 700, color: "var(--md-on-surface)" }}>
                          {course.jenisBukti.length > 0
                            ? course.jenisBukti.map((id, idx) => {
                                const found = JENIS_BUKTI_F03.find((b) => b.id === Number(id));
                                return (
                                  <span key={id} title={found ? `${id}. ${found.label}` : undefined}>
                                    {id}
                                    {idx < course.jenisBukti.length - 1 ? ", " : ""}
                                  </span>
                                );
                              })
                            : "-"}
                        </div>

                        {openBuktiInfoId === course.matkulId && (
                          <div
                            role="dialog"
                            aria-label="Keterangan Kode Jenis Bukti"
                            style={{
                              position: "absolute",
                              top: "100%",
                              left: 0,
                              marginTop: 6,
                              width: 260,
                              maxWidth: "85vw",
                              zIndex: 60,
                              background: "var(--md-surface-1)",
                              border: "1px solid var(--md-outline)",
                              borderRadius: 12,
                              boxShadow: "var(--md-shadow-3)",
                              padding: "10px 12px",
                            }}
                          >
                            <div
                              style={{
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "space-between",
                                marginBottom: 8,
                                paddingBottom: 6,
                                borderBottom: "1px solid var(--md-outline-variant)",
                              }}
                            >
                              <span style={{ fontSize: 11.5, fontWeight: 700, color: "var(--md-on-surface)" }}>
                                Keterangan Kode Jenis Bukti
                              </span>
                              <button
                                type="button"
                                onClick={() => setOpenBuktiInfoId(null)}
                                aria-label="Tutup keterangan"
                                style={{
                                  display: "inline-flex",
                                  alignItems: "center",
                                  justifyContent: "center",
                                  width: 20,
                                  height: 20,
                                  padding: 0,
                                  border: "none",
                                  borderRadius: 6,
                                  background: "transparent",
                                  color: "var(--md-on-surface-variant)",
                                  cursor: "pointer",
                                }}
                              >
                                <IconClose size={13} />
                              </button>
                            </div>
                            <div style={{ display: "flex", flexDirection: "column", gap: 3, maxHeight: 240, overflowY: "auto" }}>
                              {JENIS_BUKTI_F03.map((item) => {
                                const isSelected = course.jenisBukti.map(Number).includes(item.id);
                                return (
                                  <div
                                    key={item.id}
                                    style={{
                                      display: "flex",
                                      alignItems: "center",
                                      gap: 8,
                                      fontSize: 11.5,
                                      padding: "3px 6px",
                                      borderRadius: 6,
                                      background: isSelected ? "var(--md-primary-container)" : "transparent",
                                      color: isSelected ? "var(--md-on-primary-container)" : "var(--md-on-surface-variant)",
                                      fontWeight: isSelected ? 700 : 500,
                                    }}
                                  >
                                    <span style={{ width: 18, textAlign: "right", fontVariantNumeric: "tabular-nums", flexShrink: 0 }}>
                                      {item.id}.
                                    </span>
                                    <span>{item.label}</span>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        )}
                      </div>
                      <div style={{ marginBottom: 14 }}>
                        <div style={{ fontSize: 11, color: "var(--md-on-surface-variant)", fontWeight: 600, marginBottom: 4 }}>
                          File Bukti Portofolio
                        </div>
                        <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                          {course.buktiFileUrl ? (
                            <a
                              href={course.buktiFileUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="reksa-btn reksa-btn-secondary"
                              style={{ minHeight: 32, padding: "0 12px", fontSize: 12, textDecoration: "none", display: "inline-flex", alignItems: "center" }}
                            >
                              Buka Berkas ↗
                            </a>
                          ) : (
                            <span style={{ fontSize: 12, color: "var(--md-on-surface-variant)", fontStyle: "italic" }}>
                              Tidak ada link berkas
                            </span>
                          )}
                          {!isLocked && (
                            <button
                              type="button"
                              onClick={() => handleOpenReturn(course)}
                              className="reksa-btn reksa-btn-danger"
                              style={{ minHeight: 32, padding: "0 10px", fontSize: 11.5 }}
                            >
                              Kembalikan Bukti
                            </button>
                          )}
                        </div>
                        {course.revisionStatus === "NEED_REVISION" && (
                          <div
                            style={{
                              marginTop: 8,
                              padding: "8px 10px",
                              borderRadius: 8,
                              background: "var(--md-warning-container)",
                              border: "1px solid color-mix(in srgb, var(--md-warning) 35%, transparent)",
                              color: "var(--md-warning)",
                              fontSize: 11.5,
                              lineHeight: 1.45,
                            }}
                          >
                            <strong style={{ display: "block", marginBottom: 2 }}>Menunggu Perbaikan Mahasiswa</strong>
                            <span style={{ color: "var(--md-on-surface)" }}>{course.revisionReason}</span>
                          </div>
                        )}
                      </div>

                      <div style={{ paddingTop: 12, borderTop: "1px dashed var(--md-outline)" }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 6, marginBottom: 10 }}>
                          <label style={{ fontSize: 11, color: "var(--md-on-surface-variant)", fontWeight: 700 }}>
                            Validasi Bukti (VATM)
                          </label>
                          {!isLocked && (
                            <button
                              type="button"
                              onClick={() => handleSelectAllVatm(course.matkulId)}
                              style={{
                                fontSize: 10,
                                fontWeight: 700,
                                color: "var(--md-primary)",
                                background: "var(--md-primary-container)",
                                border: "1px solid color-mix(in srgb, var(--md-primary) 30%, transparent)",
                                padding: "3px 10px",
                                borderRadius: 999,
                                cursor: "pointer",
                                letterSpacing: "0.03em",
                              }}
                            >
                              Pilih Semua
                            </button>
                          )}
                        </div>
                        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 6 }}>
                          {[
                            { val: "V", label: "Valid" },
                            { val: "A", label: "Asli" },
                            { val: "T", label: "Terkini" },
                            { val: "M", label: "Memadai" },
                          ].map((item) => {
                            const isChecked = evalState.vatm.includes(item.val);
                            return (
                              <button
                                key={item.val}
                                type="button"
                                disabled={isLocked}
                                onClick={() => handleVatmChange(course.matkulId, item.val, !isChecked)}
                                style={{
                                  display: "flex",
                                  flexDirection: "column",
                                  alignItems: "center",
                                  justifyContent: "center",
                                  padding: "8px 4px",
                                  borderRadius: 10,
                                  cursor: isLocked ? "not-allowed" : "pointer",
                                  transition: "all 0.15s ease",
                                  background: isChecked ? "var(--md-primary)" : "var(--md-surface-1)",
                                  color: isChecked ? "var(--md-on-primary)" : "var(--md-on-surface-variant)",
                                  border: isChecked ? "1px solid var(--md-primary)" : "1px solid var(--md-outline-variant)",
                                  opacity: isLocked && !isChecked ? 0.6 : 1,
                                }}
                              >
                                <span style={{ fontSize: 14, fontWeight: 800, lineHeight: 1 }}>{item.val}</span>
                                <span style={{ fontSize: 9, fontWeight: 700, textTransform: "uppercase", marginTop: 3 }}>
                                  {item.label}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </>
                  ) : (
                    <div
                      style={{
                        height: "100%",
                        minHeight: 120,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontSize: 12.5,
                        color: "var(--md-on-surface-variant)",
                        fontWeight: 600,
                      }}
                    >
                      Belum ada data mahasiswa
                    </div>
                  )}
                </div>

                {/* KANAN: Evaluasi Penilai */}
                <div
                  className="lg:col-span-5"
                  style={{
                    padding: 14,
                    border: "1px solid var(--md-outline-variant)",
                    borderRadius: 12,
                    background: "var(--md-surface-1)",
                    minWidth: 0,
                  }}
                >
                  {hasF03 ? (
                    <>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, marginBottom: 12 }}>
                        <h5
                          style={{
                            fontSize: 11,
                            fontWeight: 700,
                            color: "var(--md-on-surface-variant)",
                            textTransform: "uppercase",
                            letterSpacing: "0.04em",
                            margin: 0,
                          }}
                        >
                          Informasi Pelaksanaan Asesmen
                        </h5>
                        {!isLocked && (
                          <button
                            onClick={() => syncScheduleToAll(course.matkulId)}
                            type="button"
                            style={{
                              fontSize: 11,
                              fontWeight: 700,
                              color: "var(--md-primary)",
                              background: "var(--md-primary-container)",
                              border: "1px solid color-mix(in srgb, var(--md-primary) 26%, transparent)",
                              padding: "3px 9px",
                              borderRadius: 6,
                              cursor: "pointer",
                              whiteSpace: "nowrap",
                            }}
                            title="Terapkan jadwal ini ke semua mata kuliah lainnya"
                          >
                            Sync ke Semua
                          </button>
                        )}
                      </div>

                      <div
                        style={{
                          display: "grid",
                          gridTemplateColumns: "1fr 1fr",
                          gap: 8,
                          marginBottom: 12,
                          fontSize: 11,
                          background: "var(--md-surface-2)",
                          padding: 10,
                          borderRadius: 10,
                        }}
                      >
                        <div>
                          <div style={{ color: "var(--md-on-surface-variant)", fontWeight: 600, marginBottom: 3 }}>Tanggal</div>
                          <input
                            type="date"
                            disabled={isLocked}
                            value={evalState.tanggalPenilaian}
                            onChange={(e) => handleFieldChange(course.matkulId, "tanggalPenilaian", e.target.value)}
                            style={fieldStyle}
                          />
                        </div>
                        <div>
                          <div style={{ color: "var(--md-on-surface-variant)", fontWeight: 600, marginBottom: 3 }}>Waktu</div>
                          <input
                            type="time"
                            disabled={isLocked}
                            value={evalState.waktuPenilaian}
                            onChange={(e) => handleFieldChange(course.matkulId, "waktuPenilaian", e.target.value)}
                            style={fieldStyle}
                          />
                        </div>
                        <div style={{ gridColumn: "1 / -1" }}>
                          <div style={{ color: "var(--md-on-surface-variant)", fontWeight: 600, marginBottom: 3 }}>Tempat / Lokasi</div>
                          <input
                            type="text"
                            disabled={isLocked}
                            value={evalState.lokasiPenilaian}
                            onChange={(e) => handleFieldChange(course.matkulId, "lokasiPenilaian", e.target.value)}
                            placeholder="Contoh: Ruang Asesmen Daring"
                            style={fieldStyle}
                          />
                        </div>
                        <div style={{ gridColumn: "1 / -1" }}>
                          <div style={{ color: "var(--md-on-surface-variant)", fontWeight: 600, marginBottom: 3 }}>Penilai 1</div>
                          <input
                            type="text"
                            disabled={isLocked}
                            value={evalState.penilai1}
                            onChange={(e) => handleFieldChange(course.matkulId, "penilai1", e.target.value)}
                            placeholder="Nama penilai utama"
                            style={fieldStyle}
                          />
                        </div>
                        <div style={{ gridColumn: "1 / -1" }}>
                          <div style={{ color: "var(--md-on-surface-variant)", fontWeight: 600, marginBottom: 3 }}>Penilai 2 (Opsional)</div>
                          <input
                            type="text"
                            disabled={isLocked}
                            value={evalState.penilai2}
                            onChange={(e) => handleFieldChange(course.matkulId, "penilai2", e.target.value)}
                            placeholder="Opsional"
                            style={fieldStyle}
                          />
                        </div>
                      </div>

                      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                        <div>
                          <label style={{ display: "block", fontSize: 11.5, color: "var(--md-on-surface-variant)", fontWeight: 700, marginBottom: 4 }}>
                            Nilai Huruf (Skala STIMI)
                          </label>
                          <select
                            disabled={isLocked}
                            style={{ ...fieldStyle, fontWeight: 700 }}
                            value={evalState.nilaiHuruf}
                            onChange={(e) => handleNilaiChange(course.matkulId, e.target.value)}
                          >
                            <option value="">-- Pilih Nilai --</option>
                            {Object.entries(GRADE_TO_SCORE).map(([g, score]) => (
                              <option key={g} value={g}>
                                {g} (setara {score})
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label style={{ display: "block", fontSize: 11.5, color: "var(--md-error)", fontWeight: 700, marginBottom: 4 }}>
                            Catatan / Justifikasi Penilai
                          </label>
                          <textarea
                            disabled={isLocked}
                            style={{
                              ...fieldStyle,
                              resize: "vertical",
                              minHeight: 62,
                              borderColor:
                                (evalState.nilaiHuruf || evalState.vatm.length > 0) && !evalState.catatanPenilai.trim()
                                  ? "var(--md-error)"
                                  : "var(--md-outline-variant)",
                            }}
                            value={evalState.catatanPenilai}
                            onChange={(e) => handleFieldChange(course.matkulId, "catatanPenilai", e.target.value)}
                            placeholder="Tuliskan catatan justifikasi penilaian..."
                            rows={2}
                          />
                        </div>
                      </div>
                    </>
                  ) : (
                    <div
                      style={{
                        height: "100%",
                        minHeight: 120,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontSize: 12.5,
                        color: "var(--md-on-surface-variant)",
                        fontWeight: 600,
                      }}
                    >
                      Terkunci (Belum ada F03)
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Modal Kembalikan Bukti ke Mahasiswa */}
      {returnTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Kembalikan Bukti ke Mahasiswa"
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 80,
            background: "rgba(6, 20, 44, 0.56)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 16,
          }}
        >
          <div
            className="md-card"
            style={{
              width: "100%",
              maxWidth: 480,
              padding: 22,
              borderRadius: 16,
              background: "var(--md-surface-1)",
              boxShadow: "var(--md-shadow-3)",
            }}
          >
            <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 12, marginBottom: 12 }}>
              <div>
                <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: "var(--md-on-surface)" }}>
                  Kembalikan Bukti ke Mahasiswa
                </h3>
                <p style={{ margin: "3px 0 0", fontSize: 12.5, color: "var(--md-on-surface-variant)" }}>
                  {returnTarget.kode} — {returnTarget.nama}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setReturnTarget(null)}
                aria-label="Tutup"
                style={{
                  background: "transparent",
                  border: "none",
                  color: "var(--md-on-surface-variant)",
                  cursor: "pointer",
                  padding: 4,
                  display: "flex",
                }}
              >
                <IconClose size={18} />
              </button>
            </div>

            <div style={{ marginBottom: 12 }}>
              <div style={{ fontSize: 11.5, fontWeight: 600, color: "var(--md-on-surface-variant)", marginBottom: 6 }}>
                Pilih alasan cepat:
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                {QUICK_RETURN_REASONS.map((reason) => (
                  <button
                    key={reason}
                    type="button"
                    onClick={() => setReturnReason(reason)}
                    style={{
                      textAlign: "left",
                      padding: "8px 10px",
                      borderRadius: 8,
                      fontSize: 12,
                      cursor: "pointer",
                      background: returnReason === reason ? "var(--md-primary-container)" : "var(--md-surface-2)",
                      color: returnReason === reason ? "var(--md-on-primary-container)" : "var(--md-on-surface)",
                      border: returnReason === reason ? "1px solid var(--md-primary)" : "1px solid var(--md-outline-variant)",
                      fontWeight: returnReason === reason ? 600 : 400,
                    }}
                  >
                    {reason}
                  </button>
                ))}
              </div>
            </div>

            <div style={{ marginBottom: 12 }}>
              <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: "var(--md-on-surface-variant)", marginBottom: 6 }}>
                Catatan untuk Mahasiswa
              </label>
              <textarea
                value={returnReason}
                onChange={(e) => setReturnReason(e.target.value)}
                rows={3}
                className="reksa-input"
                style={{ resize: "vertical" }}
                placeholder="Jelaskan apa yang harus diperbaiki mahasiswa..."
              />
            </div>

            <label
              style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
                fontSize: 12.5,
                color: "var(--md-on-surface)",
                marginBottom: 16,
                cursor: "pointer",
              }}
            >
              <input
                type="checkbox"
                checked={returnAll}
                onChange={(e) => setReturnAll(e.target.checked)}
              />
              <span>Terapkan ke semua mata kuliah di klaster ini</span>
            </label>

            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
              <button
                type="button"
                onClick={() => setReturnTarget(null)}
                className="reksa-btn reksa-btn-secondary"
                disabled={returning}
                style={{ minHeight: 38, padding: "0 16px", fontSize: 13 }}
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleSubmitReturn}
                className="reksa-btn reksa-btn-danger"
                disabled={returning}
                style={{ minHeight: 38, padding: "0 18px", fontSize: 13 }}
              >
                {returning ? "Mengirim..." : "Kirim ke Mahasiswa"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Sticky Action Bar inside page container (never covers left sidebar) */}
      {!isLocked && (
        <div
          className="md-card"
          style={{
            position: "sticky",
            bottom: 12,
            marginTop: 20,
            padding: "12px 18px",
            borderRadius: 14,
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 12,
            flexWrap: "wrap",
            zIndex: 10,
            background: "color-mix(in srgb, var(--md-surface-1) 94%, transparent)",
            backdropFilter: "blur(8px)",
            boxShadow: "var(--md-shadow-2)",
          }}
        >
          <div style={{ fontSize: 12.5, color: "var(--md-on-surface-variant)" }}>
            Progress tersimpan: <strong style={{ color: "var(--md-on-surface)" }}>{sudahDinilai}/{totalMatkul}</strong> mata kuliah
          </div>
          <div style={{ display: "flex", gap: 10 }}>
            <button
              type="button"
              onClick={handleReset}
              className="reksa-btn reksa-btn-secondary"
              disabled={saving}
              style={{ minHeight: 40, padding: "0 18px", fontSize: 13 }}
            >
              Reset Perubahan
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="reksa-btn reksa-btn-primary"
              disabled={saving}
              style={{ minHeight: 40, padding: "0 24px", fontSize: 13 }}
            >
              {saving ? "Menyimpan..." : "Simpan Penilaian"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
