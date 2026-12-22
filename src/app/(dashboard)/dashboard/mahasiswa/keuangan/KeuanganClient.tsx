"use client";

import type { FinanceSettingsData } from "@/lib/finance-settings";
import { INITIAL_PAYMENT_LABEL, REGISTRATION_FEE_LABEL } from "@/lib/payment-types";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { compressImageIfNeeded } from "@/lib/image-compressor";
import { FilePreviewModal } from "@/components/dashboard/FilePreviewModal";
import {
  IconAlertTriangle,
  IconArrowRight,
  IconCheckCircle,
  IconClipboardCheck,
  IconFileText,
  IconInfo,
  IconReceipt,
  IconWallet,
} from "@/components/dashboard/DashboardIcons";

type PaymentHistory = {
  _id: string;
  jenisPembayaran: string;
  tanggalBayar: string;
  nominal: number;
  keterangan?: string;
  statusVerifikasi: "Proses" | "Diterima" | "Ditolak";
  catatanAdmin?: string;
  buktiBayar?: string;
};

type KeuanganClientProps = {
  histori: PaymentHistory[];
  isRegistrationAccepted: boolean;
  pendingRegistrationPayment?: { tanggalBayar: string; nominal: number; createdAt: string } | null;
  rejectedRegistrationPayment?: { catatanAdmin: string; tanggalBayar: string } | null;
  settings?: FinanceSettingsData;
};

const getCleanKeterangan = (jenis: string, ket?: string) => {
  if (!ket || ket.trim() === '' || ket === '-') return null;
  const k = ket.trim();
  const lowerK = k.toLowerCase().replace(/[^a-z0-9]/g, '');
  const lowerJ = jenis.toLowerCase().replace(/[^a-z0-9]/g, '');
  if (lowerK.includes(lowerJ) || lowerJ.includes(lowerK)) return null;
  if (lowerK.includes('pembayaranpendaftaran') || lowerK.includes('biayapendaftaran')) return null;
  return k;
};

function StatusBadge({ status }: { status: PaymentHistory["statusVerifikasi"] }) {
  const style =
    status === "Diterima"
      ? { background: "var(--md-success-container)", color: "var(--md-success)", border: "1px solid rgba(16, 185, 129, 0.3)" }
      : status === "Ditolak"
        ? { background: "var(--md-error-container)", color: "var(--md-error)", border: "1px solid rgba(239, 68, 68, 0.3)" }
        : { background: "var(--md-warning-container)", color: "var(--md-warning)", border: "1px solid rgba(245, 158, 11, 0.3)" };

  return (
    <span style={{ ...style, display: "inline-flex", alignItems: "center", gap: 4, borderRadius: 6, padding: "3px 9px", fontSize: 12, fontWeight: 700 }}>
      <span>{status === "Diterima" ? "✓" : status === "Ditolak" ? "✕" : "•"}</span>
      <span>{status}</span>
    </span>
  );
}

export default function KeuanganClient({
  histori,
  isRegistrationAccepted,
  pendingRegistrationPayment,
  rejectedRegistrationPayment,
  settings,
}: KeuanganClientProps) {
  const bankName = settings?.bankName || "Bank BRI";
  const accountNumber = settings?.accountNumber || "3419-0106-7835-533";
  const accountHolder = settings?.accountHolder || "Sekolah Tinggi Ilmu Manajemen Indonesia (RPL)";
  const registrationFee = settings?.registrationFee || 250000;
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [compressing, setCompressing] = useState(false);
  const [message, setMessage] = useState({ type: "", text: "" });
  const [copied, setCopied] = useState(false);

  // Form states
  const [jenis, setJenis] = useState(isRegistrationAccepted ? "Biaya Asesmen RPL" : REGISTRATION_FEE_LABEL);
  const [nominal, setNominal] = useState(isRegistrationAccepted ? "500000" : String(registrationFee));
  const [tanggalBayar, setTanggalBayar] = useState(new Date().toISOString().split("T")[0]);
  const [keterangan, setKeterangan] = useState("");

  // File Objects
  const [fileBukti, setFileBukti] = useState<File | null>(null);
  const [fileKtp, setFileKtp] = useState<File | null>(null);
  const [fileKk, setFileKk] = useState<File | null>(null);
  const [fileAkta, setFileAkta] = useState<File | null>(null);
  const [fileIjazah, setFileIjazah] = useState<File | null>(null);
  const [previewFile, setPreviewFile] = useState<{ url: string; title: string; subtitle?: string } | null>(null);

  const isInitialFlexiblePayment = !isRegistrationAccepted && jenis === INITIAL_PAYMENT_LABEL;
  const isPendaftaran =
    !isRegistrationAccepted ||
    jenis === REGISTRATION_FEE_LABEL ||
    jenis === INITIAL_PAYMENT_LABEL ||
    jenis.toLowerCase().includes("pendaftaran");

  const nominalDigits = Number(nominal.replace(/\D/g, "")) || 0;

  const handleJenisAwalChange = (nextJenis: string) => {
    setJenis(nextJenis);
    if (nextJenis === REGISTRATION_FEE_LABEL) {
      setNominal(String(registrationFee));
    } else if (nextJenis === INITIAL_PAYMENT_LABEL) {
      setNominal((prev) => {
        const parsed = Number(prev.replace(/\D/g, "")) || 0;
        return parsed > registrationFee ? String(parsed) : "";
      });
    }
  };

  // Copy bank account number
  const handleCopyRekening = async () => {
    try {
      await navigator.clipboard.writeText(accountNumber.replace(/\D/g, "") || "341901067835533");
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  };

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    setMessage({ type: "", text: "" });

    // Client-side validations
    const submitNominal = isRegistrationAccepted || isInitialFlexiblePayment ? nominalDigits : registrationFee;
    if (isInitialFlexiblePayment && submitNominal < registrationFee) {
      setMessage({
        type: "error",
        text: `Nominal Pembayaran Awal minimal Rp ${registrationFee.toLocaleString("id-ID")}.`,
      });
      return;
    }

    if (!fileBukti) {
      setMessage({ type: "error", text: "File bukti pembayaran transfer bank wajib diunggah." });
      return;
    }

    if (isPendaftaran) {
      if (!fileKtp) {
        setMessage({ type: "error", text: "Foto / Scan KTP Asli wajib diunggah." });
        return;
      }
      if (!fileKk) {
        setMessage({ type: "error", text: "Foto / Scan Kartu Keluarga (KK) wajib diunggah." });
        return;
      }
      if (!fileAkta) {
        setMessage({ type: "error", text: "Foto / Scan Akta Kelahiran wajib diunggah." });
        return;
      }
      if (!fileIjazah) {
        setMessage({ type: "error", text: "Foto / Scan Ijazah SMA/Sederajat wajib diunggah." });
        return;
      }
    }

    setLoading(true);
    setCompressing(true);

    try {
      const formData = new FormData();
      formData.set("jenis", jenis);
      formData.set("tanggal_bayar", tanggalBayar);
      formData.set("nominal", String(submitNominal));
      formData.set("keterangan", keterangan);

      // Smart auto-resize compression before uploading
      if (fileBukti) {
        const compressed = await compressImageIfNeeded(fileBukti);
        formData.set("bukti", compressed);
      }
      if (fileKtp) {
        const compressed = await compressImageIfNeeded(fileKtp);
        formData.set("file_ktp", compressed);
      }
      if (fileKk) {
        const compressed = await compressImageIfNeeded(fileKk);
        formData.set("file_kk", compressed);
      }
      if (fileAkta) {
        const compressed = await compressImageIfNeeded(fileAkta);
        formData.set("file_akta", compressed);
      }
      if (fileIjazah) {
        const compressed = await compressImageIfNeeded(fileIjazah);
        formData.set("file_ijazah", compressed);
      }

      setCompressing(false);

      const response = await fetch("/api/mahasiswa/keuangan/upload", {
        method: "POST",
        body: formData,
      });

      const result = await response.json().catch(() => ({
        success: false,
        error: `Gagal membaca respons server (kode status: ${response.status}).`,
      }));

      if (result.success) {
        setMessage({
          type: "success",
          text: "Foto berhasil dioptimalkan dan berkas pendaftaran berhasil dikirim. Menunggu verifikasi tim keuangan.",
        });
        setTimeout(() => setMessage({ type: "", text: "" }), 6000);
        form?.reset();
        setFileBukti(null);
        setFileKtp(null);
        setFileKk(null);
        setFileAkta(null);
        setFileIjazah(null);
        router.refresh();
      } else {
        setMessage({ type: "error", text: result.error || "Terjadi kesalahan saat mengunggah berkas." });
      }
    } catch (err: any) {
      console.error(err);
      setMessage({ type: "error", text: err.message || "Gagal mengompresi atau mengunggah berkas." });
    } finally {
      setLoading(false);
      setCompressing(false);
    }
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 24, width: "100%" }}>
      {/* ── Bagian Atas: Grid Asimetris 65 : 35 (Form Kiri & Rekening/Helpdesk Kanan) ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* ── Kolom Kiri (~65%): Form Pembayaran Pendaftaran / Lanjutan ── */}
        <div className="lg:col-span-7 xl:col-span-8 flex flex-col gap-4">
          
          <div className="md-card" style={{ overflow: "hidden" }}>
            <div
              style={{
                padding: "16px 20px",
                borderBottom: "1px solid var(--md-outline-variant)",
                background: "var(--md-surface-2)",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                flexWrap: "wrap",
                gap: 8,
              }}
            >
              <div>
                <p
                  style={{
                    color: "var(--md-primary)",
                    fontSize: 12,
                    fontWeight: 700,
                    letterSpacing: "0.06em",
                    textTransform: "uppercase",
                    margin: 0,
                  }}
                >
                  {!isRegistrationAccepted ? "Form Pendaftaran" : "Form Transaksi"}
                </p>
                <h2
                  style={{
                    margin: "2px 0 0",
                    color: "var(--md-on-surface)",
                    fontSize: 16,
                    fontWeight: 700,
                  }}
                >
                  {!isRegistrationAccepted ? "Konfirmasi Pendaftaran & Berkas" : "Konfirmasi Pembayaran"}
                </h2>
              </div>
            </div>

            <div style={{ padding: "22px 24px" }}>
              {message.text && (
                <div
                  style={{
                    marginBottom: 18,
                    borderRadius: 12,
                    border: message.type === "success" ? "1px solid var(--md-success)" : "1px solid var(--md-error)",
                    background: message.type === "success" ? "var(--md-success-container)" : "var(--md-error-container)",
                    color: message.type === "success" ? "var(--md-success)" : "var(--md-error)",
                    padding: "14px 16px",
                    fontSize: 13,
                    fontWeight: 700,
                    display: "flex",
                    alignItems: "center",
                    gap: 10,
                  }}
                >
                  <span style={{ display: "flex", flexShrink: 0 }}>
                    {message.type === "success" ? <IconCheckCircle size={18} /> : <IconAlertTriangle size={18} />}
                  </span>
                  <span>{message.text}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} style={{ display: "grid", gap: 16 }}>
                
                {/* ── Field Khusus Pendaftar Baru vs Mahasiswa Lunas ── */}
                {!isRegistrationAccepted ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="jenis-pembayaran-awal" style={labelStyle}>
                        Jenis Pembayaran <span className="text-red-500">*</span>
                      </label>
                      <select
                        id="jenis-pembayaran-awal"
                        name="jenis"
                        required
                        value={jenis}
                        onChange={(e) => handleJenisAwalChange(e.target.value)}
                        style={fieldStyle}
                      >
                        <option value={REGISTRATION_FEE_LABEL}>
                          {REGISTRATION_FEE_LABEL} (Rp {registrationFee.toLocaleString("id-ID")})
                        </option>
                        <option value={INITIAL_PAYMENT_LABEL}>
                          {INITIAL_PAYMENT_LABEL} (Nominal Bebas)
                        </option>
                      </select>
                      <p style={{ margin: "6px 0 0", fontSize: 12, color: "var(--md-on-surface-variant)", lineHeight: 1.4 }}>
                        {isInitialFlexiblePayment
                          ? "Bisa langsung transfer lebih besar di awal (mis. Rp 5.000.000 atau Rp 8.000.000)."
                          : `Tetap bisa bayar biaya pendaftaran saja (Rp ${registrationFee.toLocaleString("id-ID")}).`}
                      </p>
                    </div>

                    <div>
                      <label htmlFor="nominal-pembayaran-awal" style={labelStyle}>
                        {isInitialFlexiblePayment ? "Nominal Transfer (Rp)" : "Tarif Biaya Registrasi"}{" "}
                        <span className="text-red-500">*</span>
                      </label>
                      {isInitialFlexiblePayment ? (
                        <>
                          <input
                            id="nominal-pembayaran-awal"
                            type="text"
                            inputMode="numeric"
                            name="nominal"
                            required
                            value={nominal}
                            onChange={(e) => setNominal(e.target.value.replace(/\D/g, ""))}
                            placeholder="Contoh: 5000000"
                            style={{ ...fieldStyle, fontVariantNumeric: "tabular-nums" }}
                          />
                          <p
                            style={{
                              margin: "6px 0 0",
                              fontSize: 12,
                              fontWeight: nominalDigits >= registrationFee ? 700 : 600,
                              color:
                                nominal.length > 0 && nominalDigits < registrationFee
                                  ? "var(--md-error)"
                                  : nominalDigits >= registrationFee
                                    ? "var(--md-primary)"
                                    : "var(--md-on-surface-variant)",
                              lineHeight: 1.4,
                            }}
                          >
                            {nominalDigits > 0
                              ? `Terbaca: Rp ${nominalDigits.toLocaleString("id-ID")}${nominalDigits < registrationFee ? ` (minimal Rp ${registrationFee.toLocaleString("id-ID")})` : ""}`
                              : `Ketik angka tanpa titik. Minimal Rp ${registrationFee.toLocaleString("id-ID")}.`}
                          </p>
                        </>
                      ) : (
                        <>
                          <input type="hidden" name="nominal" value={String(registrationFee)} />
                          <div
                            style={{
                              minHeight: 46,
                              display: "flex",
                              alignItems: "center",
                              padding: "0 14px",
                              borderRadius: 12,
                              background: "var(--md-surface-2)",
                              color: "var(--md-on-surface)",
                              fontWeight: 700,
                              fontSize: 14,
                              border: "1px solid var(--md-outline-variant)",
                            }}
                          >
                            Rp {registrationFee.toLocaleString("id-ID")}{" "}
                            <span style={{ marginLeft: 8, fontSize: 12, fontWeight: 600, color: "var(--md-on-surface-variant)" }}>
                              (Biaya Pendaftaran RPL)
                            </span>
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label style={labelStyle}>
                        Jenis Pembayaran <span className="text-red-500">*</span>
                      </label>
                      <select
                        name="jenis"
                        required
                        value={jenis}
                        onChange={(e) => setJenis(e.target.value)}
                        style={fieldStyle}
                      >
                        <option value="Biaya Asesmen RPL">Biaya Asesmen RPL</option>
                        <option value="Pembayaran Cicilan RPL">Pembayaran Cicilan RPL</option>
                        <option value="Pembayaran Pelunasan RPL">Pembayaran Pelunasan RPL</option>
                        <option value="Pembayaran Jurnal / Skripsi">Pembayaran Jurnal / Skripsi</option>
                        <option value="Pembayaran Wisuda">Pembayaran Wisuda</option>
                      </select>
                    </div>

                    <div>
                      <label style={labelStyle}>
                        Nominal Transfer (Rp) <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="number"
                        name="nominal"
                        required
                        value={nominal}
                        onChange={(e) => setNominal(e.target.value)}
                        placeholder="Contoh: 500000"
                        style={fieldStyle}
                      />
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Tanggal Transfer */}
                  <div>
                    <label style={labelStyle}>
                      Tanggal Transfer Bank <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="date"
                      name="tanggal_bayar"
                      required
                      value={tanggalBayar}
                      onChange={(e) => setTanggalBayar(e.target.value)}
                      style={fieldStyle}
                    />
                  </div>

                  {/* Keterangan */}
                  <div>
                    <label style={labelStyle}>
                      Keterangan / Nama Pemilik Rekening Pengirim
                    </label>
                    <input
                      type="text"
                      name="keterangan"
                      value={keterangan}
                      onChange={(e) => setKeterangan(e.target.value)}
                      placeholder="Contoh: Transfer via BRI Mobile a.n Ahmad"
                      style={fieldStyle}
                    />
                  </div>
                </div>

                {/* ── Box Upload Bukti Transfer ── */}
                <div>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                    <label style={{ ...labelStyle, marginBottom: 0 }}>
                      1. Bukti Transfer Bank (Resi / Struk / Screenshot m-Banking) <span className="text-red-500">*</span>
                    </label>
                    <span style={{ fontSize: 12, fontWeight: 600, color: "var(--md-on-surface-variant)" }}>
                      Foto otomatis diringankan
                    </span>
                  </div>
                  <div
                    style={{
                      border: fileBukti ? "1.5px solid var(--md-primary)" : "1.5px dashed var(--md-outline)",
                      borderRadius: 14,
                      background: "var(--md-surface-2)",
                      padding: "16px 20px",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      flexWrap: "wrap",
                      gap: 12,
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                      <div style={{ width: 42, height: 42, borderRadius: 10, background: "var(--md-primary-container)", color: "var(--md-on-primary-container)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                        <IconReceipt size={20} />
                      </div>
                      <div>
                        <p style={{ margin: 0, fontSize: 13, fontWeight: 700, color: "var(--md-on-surface)" }}>
                          {fileBukti ? fileBukti.name : "Pilih file struk bukti transfer"}
                        </p>
                        <p style={{ margin: "2px 0 0", fontSize: 12, color: "var(--md-on-surface-variant)" }}>
                          {fileBukti ? `Ukuran: ${(fileBukti.size / 1024).toFixed(0)} KB (akan di-resize otomatis jika foto besar)` : "Format didukung: JPG, PNG, atau PDF"}
                        </p>
                      </div>
                    </div>

                    <label
                      htmlFor="bukti-pembayaran"
                      style={{
                        padding: "9px 18px",
                        borderRadius: 10,
                        background: "var(--md-primary)",
                        color: "var(--md-on-primary)",
                        cursor: "pointer",
                        fontSize: 13,
                        fontWeight: 700,
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 6,
                      }}
                    >
                      <IconFileText size={15} />
                      <span>{fileBukti ? "Ganti File" : "Pilih Bukti Transfer"}</span>
                    </label>
                    <input
                      id="bukti-pembayaran"
                      type="file"
                      accept=".jpg,.jpeg,.png,.webp,.pdf"
                      required={!isRegistrationAccepted}
                      onChange={(e) => setFileBukti(e.currentTarget.files?.[0] || null)}
                      style={{ position: "absolute", width: 1, height: 1, padding: 0, margin: -1, overflow: "hidden", clip: "rect(0, 0, 0, 0)", whiteSpace: "nowrap", border: 0 }}
                    />
                  </div>
                </div>

                {/* ── Dokumen Wajib Calon Mahasiswa (Wajib Pendaftaran) ── */}
                {isPendaftaran && (
                  <div style={{ marginTop: 6, padding: "16px 18px", borderRadius: 12, background: "var(--md-surface-2)", border: "1px solid var(--md-outline-variant)" }}>
                    <div style={{ marginBottom: 14 }}>
                      <p style={{ color: "var(--md-primary)", fontSize: 12, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.06em", display: "flex", alignItems: "center", gap: 6, margin: 0 }}>
                        <IconClipboardCheck size={15} />
                        <span>4 Berkas Legalitas Calon Mahasiswa</span>
                      </p>
                      <p style={{ color: "var(--md-on-surface-variant)", fontSize: 13, marginTop: 4, lineHeight: 1.5 }}>
                        Foto langsung dari kamera HP atau file PDF yang jelas terbaca (ukuran foto besar akan diringankan otomatis).
                      </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {/* Foto KTP */}
                      <div style={{ padding: "10px 12px", background: "var(--md-surface-1)", borderRadius: 12, border: "1px solid var(--md-outline-variant)" }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                          <span style={{ fontSize: 12, fontWeight: 700, color: "var(--md-on-surface)" }}>KTP Asli <span className="text-red-500">*</span></span>
                          {fileKtp && <span style={{ fontSize: 12, fontWeight: 700, color: "var(--md-primary)" }}>✓ Terpilih</span>}
                        </div>
                        <input
                          type="file"
                          accept=".jpg,.jpeg,.png,.webp,.pdf"
                          required={isPendaftaran}
                          onChange={(e) => setFileKtp(e.currentTarget.files?.[0] || null)}
                          style={{ ...fieldStyle, minHeight: 40, padding: "7px 10px", fontSize: 13 }}
                        />
                        
                      </div>

                      {/* Foto KK */}
                      <div style={{ padding: "10px 12px", background: "var(--md-surface-1)", borderRadius: 12, border: "1px solid var(--md-outline-variant)" }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                          <span style={{ fontSize: 12, fontWeight: 700, color: "var(--md-on-surface)" }}>Kartu Keluarga (KK) <span className="text-red-500">*</span></span>
                          {fileKk && <span style={{ fontSize: 12, fontWeight: 700, color: "var(--md-primary)" }}>✓ Terpilih</span>}
                        </div>
                        <input
                          type="file"
                          accept=".jpg,.jpeg,.png,.webp,.pdf"
                          required={isPendaftaran}
                          onChange={(e) => setFileKk(e.currentTarget.files?.[0] || null)}
                          style={{ ...fieldStyle, minHeight: 40, padding: "7px 10px", fontSize: 13 }}
                        />
                        
                      </div>

                      {/* Foto Akta Kelahiran */}
                      <div style={{ padding: "10px 12px", background: "var(--md-surface-1)", borderRadius: 12, border: "1px solid var(--md-outline-variant)" }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                          <span style={{ fontSize: 12, fontWeight: 700, color: "var(--md-on-surface)" }}>Akta Kelahiran <span className="text-red-500">*</span></span>
                          {fileAkta && <span style={{ fontSize: 12, fontWeight: 700, color: "var(--md-primary)" }}>✓ Terpilih</span>}
                        </div>
                        <input
                          type="file"
                          accept=".jpg,.jpeg,.png,.webp,.pdf"
                          required={isPendaftaran}
                          onChange={(e) => setFileAkta(e.currentTarget.files?.[0] || null)}
                          style={{ ...fieldStyle, minHeight: 40, padding: "7px 10px", fontSize: 13 }}
                        />
                        
                      </div>

                      {/* Foto Ijazah SMA */}
                      <div style={{ padding: "10px 12px", background: "var(--md-surface-1)", borderRadius: 12, border: "1px solid var(--md-outline-variant)" }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                          <span style={{ fontSize: 12, fontWeight: 700, color: "var(--md-on-surface)" }}>Ijazah SMA/Sederajat <span className="text-red-500">*</span></span>
                          {fileIjazah && <span style={{ fontSize: 12, fontWeight: 700, color: "var(--md-primary)" }}>✓ Terpilih</span>}
                        </div>
                        <input
                          type="file"
                          accept=".jpg,.jpeg,.png,.webp,.pdf"
                          required={isPendaftaran}
                          onChange={(e) => setFileIjazah(e.currentTarget.files?.[0] || null)}
                          style={{ ...fieldStyle, minHeight: 40, padding: "7px 10px", fontSize: 13 }}
                        />
                        
                      </div>
                    </div>
                  </div>
                )}

                {/* Tombol Submit CTA Utama */}
                <button
                  type="submit"
                  disabled={loading || compressing}
                  style={{
                    minHeight: 48,
                    marginTop: 4,
                    border: 0,
                    borderRadius: 10,
                    background: "var(--md-primary)",
                    color: "var(--md-on-primary)",
                    cursor: loading || compressing ? "wait" : "pointer",
                    fontSize: 14,
                    fontWeight: 700,
                    opacity: loading || compressing ? 0.75 : 1,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 8,
                    transition: "all 0.18s ease",
                  }}
                >
                  <span>
                    {compressing
                      ? "Mengompresi & Mengoptimalkan Foto..."
                      : loading
                      ? "Mengunggah Berkas ke Server..."
                      : !isRegistrationAccepted
                      ? "Kirim Bukti Bayar & 4 Berkas Pendaftaran"
                      : "Kirim Konfirmasi Pembayaran"}
                  </span>
                  <span>→</span>
                </button>
              </form>
            </div>
          </div>
        </div>

        {/* ── Kolom Kanan (~35%): Rekening Resmi BRI & Helpdesk Riswan ── */}
        <div className="lg:col-span-5 xl:col-span-4 flex flex-col gap-4">
          
          {/* 1. Kartu Rekening Resmi BRI */}
          <div
            className="md-card"
            style={{
              padding: "22px 20px",
              background: "linear-gradient(135deg, var(--md-surface-1) 0%, var(--md-surface-2) 100%)",
              border: "1px solid var(--md-primary)",
              position: "relative",
              overflow: "hidden",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
              <span
                style={{
                  fontSize: 12,
                  fontWeight: 700,
                  textTransform: "uppercase",
                  letterSpacing: "0.06em",
                  padding: "4px 10px",
                  borderRadius: 6,
                  background: "var(--md-primary-container)",
                  color: "var(--md-primary)",
                }}
              >
                Rekening Resmi RPL
              </span>
              <span style={{ fontSize: 12, fontWeight: 700, color: "var(--md-on-surface)" }}>
                {bankName}
              </span>
            </div>

            <p style={{ margin: "0 0 4px", fontSize: 12, fontWeight: 700, color: "var(--md-on-surface-variant)", textTransform: "uppercase", letterSpacing: "0.04em" }}>
              Nomor Rekening Tujuan
            </p>
            <div style={{ display: "flex", alignItems: "baseline", gap: 8, margin: "2px 0 6px" }}>
              <span style={{ fontSize: 20, fontWeight: 700, letterSpacing: "0.03em", fontVariantNumeric: "tabular-nums", color: "var(--md-on-surface)" }}>
                {accountNumber}
              </span>
            </div>
            <p style={{ margin: "0 0 16px", fontSize: 12, fontWeight: 700, color: "var(--md-on-surface-variant)" }}>
              A.n <strong style={{ color: "var(--md-on-surface)" }}>{accountHolder}</strong>
            </p>

            <button
              onClick={handleCopyRekening}
              type="button"
              style={{
                width: "100%",
                padding: "9px 14px",
                borderRadius: 10,
                border: "1px solid var(--md-primary)",
                background: copied ? "var(--md-primary)" : "var(--md-surface-1)",
                color: copied ? "var(--md-on-primary)" : "var(--md-primary)",
                fontSize: 12,
                fontWeight: 700,
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 6,
                transition: "all 0.18s ease",
              }}
            >
              <span>{copied ? "Nomor Rekening Tersalin" : `Salin Nomor Rekening ${bankName}`}</span>
            </button>
          </div>

          {/* 3. Kartu Kontak WhatsApp Helpdesk Keuangan Riswan */}
          <div
            className="md-card"
            style={{
              padding: "18px 20px",
              background: "var(--md-surface-1)",
              border: "1px solid var(--md-outline-variant)",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10 }}>
              <div
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: 10,
                  background: "#15803d",
                  color: "#ffffff",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  flexShrink: 0,
                }}
              >
                <IconInfo size={18} />
              </div>
              <div>
                <p style={{ margin: 0, fontSize: 13, fontWeight: 700, color: "var(--md-on-surface)" }}>
                  Helpdesk Keuangan RPL
                </p>
                <p style={{ margin: "2px 0 0", fontSize: 12, color: "var(--md-on-surface-variant)", fontWeight: 600 }}>
                  Riswan (+62 851-7448-9071)
                </p>
              </div>
            </div>
            <p style={{ margin: "0 0 12px", fontSize: 13, color: "var(--md-on-surface-variant)", lineHeight: 1.45 }}>
              Hubungi admin keuangan jika membutuhkan bantuan transaksi.
            </p>
            <a
              href="https://wa.me/6285174489071?text=Halo%20Pak%20Riswan%20(Keuangan%20STIMI),%20saya%20calon%20mahasiswa%20RPL%20ingin%20konfirmasi%20pembayaran%20pendaftaran."
              target="_blank"
              rel="noopener noreferrer"
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 8,
                padding: "9px 16px",
                borderRadius: 10,
                background: "#15803d",
                color: "#ffffff",
                fontSize: 13,
                fontWeight: 700,
                textDecoration: "none",
              }}
            >
              <span>Chat WhatsApp Admin Keuangan</span>
              <IconArrowRight size={14} />
            </a>
          </div>

        </div>
      </div>

      {/* ── Bagian Bawah: Riwayat Transaksi Full Width (100% Lebar Layar) ── */}
      <div className="md-card" style={{ overflow: "hidden", width: "100%" }}>
        <div style={{ padding: "18px 24px", borderBottom: "1px solid var(--md-outline-variant)", background: "var(--md-surface-2)", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
          <div>
            <p style={{ color: "var(--md-primary)", fontSize: 12, fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase" }}>
              Histori
            </p>
            <h2 style={{ marginTop: 2, color: "var(--md-on-surface)", fontSize: 16, fontWeight: 700 }}>
              Riwayat Transaksi & Status Validasi
            </h2>
          </div>
          <span style={{ borderRadius: 6, background: "var(--md-surface-1)", color: "var(--md-on-surface-variant)", border: "1px solid var(--md-outline-variant)", padding: "5px 12px", fontSize: 12, fontWeight: 700 }}>
            {histori.length} Transaksi Tercatat
          </span>
        </div>

        {histori.length === 0 ? (
          <div style={{ minHeight: 220, display: "flex", alignItems: "center", justifyContent: "center", padding: 32 }}>
            <div style={{ maxWidth: 380, textAlign: "center" }}>
              <div style={{ width: 52, height: 52, margin: "0 auto 12px", borderRadius: 12, background: "var(--md-primary-container)", color: "var(--md-on-primary-container)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <IconWallet size={24} />
              </div>
              <p style={{ color: "var(--md-on-surface)", fontSize: 14, fontWeight: 700, margin: 0 }}>
                Belum Ada Riwayat Transaksi
              </p>
              <p style={{ marginTop: 6, color: "var(--md-on-surface-variant)", fontSize: 12, lineHeight: 1.55 }}>
                Setelah Anda mengirimkan konfirmasi pembayaran pendaftaran di atas, riwayat status dan catatan verifikasi keuangan akan tampil di sini.
              </p>
            </div>
          </div>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", minWidth: 600, borderCollapse: "collapse", textAlign: "left" }}>
              <thead>
                <tr style={{ background: "var(--md-surface-2)", borderBottom: "1px solid var(--md-outline-variant)" }}>
                  {["Tanggal", "Jenis Transaksi", "Nominal", "Bukti Resi", "Status"].map((heading) => (
                    <th key={heading} style={{ padding: "10px 14px", color: "var(--md-on-surface-variant)", fontSize: 12, fontWeight: 700, letterSpacing: "0.04em", textTransform: "uppercase" }}>
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {histori.map((h) => {
                  const cleanKet = getCleanKeterangan(h.jenisPembayaran, h.keterangan);
                  return (
                    <tr key={h._id} style={{ borderBottom: "1px solid var(--md-outline-variant)" }}>
                      <td style={{ padding: "10px 14px", color: "var(--md-on-surface-variant)", fontSize: 12, fontWeight: 600, whiteSpace: "nowrap" }}>
                        {new Date(h.tanggalBayar).toLocaleDateString("id-ID", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })}
                      </td>
                      <td style={{ padding: "8px 14px" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 7, flexWrap: "wrap" }}>
                          <span style={{ color: "var(--md-on-surface)", fontSize: 12, fontWeight: 700 }}>
                            {h.jenisPembayaran}
                          </span>
                          {cleanKet && (
                            <span style={{ fontSize: 12, color: "var(--md-on-surface-variant)", fontWeight: 600 }}>
                              ({cleanKet})
                            </span>
                          )}
                          {h.statusVerifikasi === "Ditolak" && h.catatanAdmin && (
                            <span
                              style={{
                                fontSize: 12,
                                fontWeight: 700,
                                color: "var(--md-error)",
                                background: "var(--md-error-container)",
                                padding: "1px 6px",
                                borderRadius: 4,
                                border: "1px solid rgba(239, 68, 68, 0.25)",
                              }}
                            >
                              Revisi: {h.catatanAdmin}
                            </span>
                          )}
                        </div>
                      </td>
                      <td style={{ padding: "8px 14px", color: "var(--md-on-surface)", fontSize: 12, fontWeight: 700, whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums" }}>
                        Rp {Number(h.nominal || 0).toLocaleString("id-ID")}
                      </td>
                      <td style={{ padding: "8px 14px", whiteSpace: "nowrap" }}>
                        {h.buktiBayar ? (
                          <button
                            type="button"
                            onClick={() =>
                              setPreviewFile({
                                url: h.buktiBayar!,
                                title: `Bukti ${h.jenisPembayaran}`,
                                subtitle: `Rp ${Number(h.nominal || 0).toLocaleString("id-ID")} • ${new Date(h.tanggalBayar).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })}`,
                              })
                            }
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              gap: 4,
                              fontSize: 12,
                              fontWeight: 700,
                              color: "var(--md-primary)",
                              cursor: "pointer",
                              padding: "5px 12px",
                              borderRadius: 8,
                              background: "var(--md-primary-container)",
                              border: "1px solid var(--md-outline-variant)",
                            }}
                          >
                            <span>Lihat File</span>
                          </button>
                        ) : (
                          <span style={{ fontSize: 12, color: "var(--md-on-surface-variant)" }}>-</span>
                        )}
                      </td>
                      <td style={{ padding: "8px 14px", whiteSpace: "nowrap" }}>
                        <StatusBadge status={h.statusVerifikasi} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <FilePreviewModal
        isOpen={Boolean(previewFile)}
        fileUrl={previewFile?.url ?? null}
        title={previewFile?.title}
        subtitle={previewFile?.subtitle}
        onClose={() => setPreviewFile(null)}
      />
    </div>
  );
}

const labelStyle: React.CSSProperties = {
  display: "block",
  marginBottom: 6,
  color: "var(--md-on-surface-variant)",
  fontSize: 12,
  fontWeight: 700,
  letterSpacing: "0.02em",
};

const fieldStyle: React.CSSProperties = {
  width: "100%",
  minHeight: 46,
  border: "1px solid var(--md-outline-variant)",
  borderRadius: 12,
  background: "var(--md-surface-2)",
  color: "var(--md-on-surface)",
  padding: "0 14px",
  outline: "none",
  fontSize: 14,
  fontWeight: 600,
};
