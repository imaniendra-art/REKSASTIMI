"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { AlertNotice, PageHero } from "@/components/dashboard/UIComponents";
import { useFeedback } from "@/components/dashboard/FeedbackProvider";
import { IconChevronLeft } from "@/components/dashboard/DashboardIcons";

type BiodataResponse = {
  user?: { name?: string; email?: string };
  profile?: any;
};

export default function BiodataPenilaiPage() {
  const queryClient = useQueryClient();
  const { toast } = useFeedback();
  const [saving, setSaving] = useState(false);
  const [ttdFile, setTtdFile] = useState<File | null>(null);
  const [selectedJenis, setSelectedJenis] = useState<string | null>(null);

  const {
    data,
    isLoading: loading,
    error: queryError,
    refetch,
  } = useQuery({
    queryKey: ["penilai_biodata"],
    queryFn: async () => {
      const res = await fetch("/api/penilai/biodata");
      if (!res.ok) throw new Error("Gagal mengambil data biodata");
      return res.json() as Promise<BiodataResponse>;
    },
  });

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const file = e.target.files[0];
      if (file.type !== "image/png") {
        toast.warning("File tanda tangan harus berformat PNG.");
        e.target.value = "";
        return;
      }
      if (file.size > 2 * 1024 * 1024) {
        toast.warning("Ukuran file maksimal 2 MB.");
        e.target.value = "";
        return;
      }
      setTtdFile(file);
    }
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!data) return;
    setSaving(true);

    try {
      const formData = new FormData(e.currentTarget);
      const payload: any = Object.fromEntries(formData.entries());

      const pengalamanMengajar = [];
      for (let i = 1; i <= 5; i++) {
        if (payload[`mk_${i}`] || payload[`inst_${i}`]) {
          pengalamanMengajar.push({
            mataKuliah: payload[`mk_${i}`],
            institusi: payload[`inst_${i}`],
            tahun: payload[`tahun_mk_${i}`],
          });
        }
      }

      const pengalamanIndustri = [];
      for (let i = 1; i <= 3; i++) {
        if (payload[`pt_${i}`] || payload[`pos_${i}`]) {
          pengalamanIndustri.push({
            perusahaan: payload[`pt_${i}`],
            posisi: payload[`pos_${i}`],
            tahun: payload[`tahun_pt_${i}`],
          });
        }
      }

      const sertifikasiProfesi = [];
      for (let i = 1; i <= 3; i++) {
        if (payload[`cert_${i}`] || payload[`lembaga_${i}`]) {
          sertifikasiProfesi.push({
            namaSertifikat: payload[`cert_${i}`],
            lembaga: payload[`lembaga_${i}`],
            tahun: payload[`tahun_cert_${i}`],
          });
        }
      }

      payload.pengalamanMengajar = pengalamanMengajar;
      payload.pengalamanIndustri = pengalamanIndustri;
      payload.sertifikasiProfesi = sertifikasiProfesi;

      payload.riwayatPendidikan = {
        s1: { kampus: payload.s1_kampus, tahunLulus: payload.s1_tahun, prodi: payload.s1_prodi },
        s2: { kampus: payload.s2_kampus, tahunLulus: payload.s2_tahun, prodi: payload.s2_prodi },
        s3: { kampus: payload.s3_kampus, tahunLulus: payload.s3_tahun, prodi: payload.s3_prodi },
      };

      if (ttdFile) {
        const ttdData = new FormData();
        ttdData.append("file", ttdFile);
        const ttdRes = await fetch("/api/upload/ttd", {
          method: "POST",
          body: ttdData,
        });
        const ttdJson = await ttdRes.json();
        if (!ttdRes.ok) throw new Error(ttdJson.message || "Gagal mengunggah scan TTD.");
        payload.scanTtdUrl = ttdJson.url;
      } else {
        payload.scanTtdUrl = data.profile?.scanTtdUrl || "";
      }

      const res = await fetch("/api/penilai/biodata", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const json = await res.json();
      if (!res.ok) throw new Error(json.message || "Gagal menyimpan biodata.");

      toast.success("Biodata penilai berhasil disimpan.");
      setTtdFile(null);
      setSelectedJenis(null);
      await Promise.all([
        refetch(),
        queryClient.invalidateQueries({ queryKey: ["penilai_dashboard"] }),
      ]);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err: any) {
      toast.error(err.message || "Gagal menyimpan biodata.");
    } finally {
      setSaving(false);
    }
  };

  const labelStyle: React.CSSProperties = {
    fontSize: 12,
    fontWeight: 600,
    color: "var(--md-on-surface-variant)",
    marginBottom: 6,
    display: "block",
  };
  const sectionStyle: React.CSSProperties = {
    padding: 22,
    borderRadius: 14,
    marginBottom: 20,
  };
  const titleStyle: React.CSSProperties = {
    fontSize: 15,
    fontWeight: 700,
    color: "var(--md-on-surface)",
    margin: "0 0 16px",
    paddingBottom: 10,
    borderBottom: "1px solid var(--md-outline-variant)",
  };

  if (loading) {
    return (
      <div className="md-card" style={{ padding: 36, textAlign: "center", color: "var(--md-on-surface-variant)" }}>
        Memuat biodata penilai...
      </div>
    );
  }

  if (queryError || !data) {
    return (
      <div style={{ width: "100%" }}>
        <AlertNotice
          tone="error"
          title="Gagal Memuat Biodata"
          message={queryError instanceof Error ? queryError.message : "Data biodata tidak ditemukan."}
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

  const profile = data.profile || {};
  const jenisPenilai = selectedJenis ?? profile.jenisPenilai ?? "";

  return (
    <div style={{ width: "100%", maxWidth: 1040, margin: "0 auto", paddingBottom: 32 }}>
      <PageHero
        title="Biodata Penilai"
        subtitle="Data ini digunakan untuk cetak form F04/F05 serta SK Penugasan sebagai bagian dari dokumen mutu RPL."
        tone="primary"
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

      <form onSubmit={handleSubmit}>
        <div className="md-card" style={sectionStyle}>
          <h3 style={titleStyle}>Informasi Dasar</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label style={labelStyle}>Nama Lengkap & Gelar</label>
              <input name="namaLengkap" defaultValue={data.user?.name} required className="reksa-input" />
            </div>
            <div>
              <label style={labelStyle}>Email</label>
              <input name="email" type="email" defaultValue={data.user?.email} className="reksa-input" />
            </div>
            <div>
              <label style={labelStyle}>NIDN / NIK / NIP</label>
              <input name="nidn" defaultValue={profile.nidn} className="reksa-input" />
            </div>
            <div>
              <label style={labelStyle}>No HP / WhatsApp</label>
              <input name="noHp" defaultValue={profile.noHp} className="reksa-input" />
            </div>
            <div>
              <label style={labelStyle}>Jenis Penilai</label>
              <select
                name="jenisPenilai"
                value={jenisPenilai}
                onChange={(e) => setSelectedJenis(e.target.value)}
                required
                className="reksa-input"
              >
                <option value="">-- Pilih --</option>
                <option value="Akademisi">Akademisi (F04)</option>
                <option value="Praktisi">Praktisi (F05)</option>
                <option value="Internal">Internal</option>
                <option value="Eksternal">Eksternal</option>
              </select>
            </div>
            <div>
              <label style={labelStyle}>Instansi Saat Ini</label>
              <input name="instansi" defaultValue={profile.instansi} className="reksa-input" />
            </div>
          </div>
        </div>

        <div className="md-card" style={sectionStyle}>
          <h3 style={titleStyle}>Identitas Pribadi</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label style={labelStyle}>Jenis Kelamin</label>
              <select name="jenisKelamin" defaultValue={profile.jenisKelamin} className="reksa-input">
                <option value="">-- Pilih --</option>
                <option value="Pria">Pria</option>
                <option value="Wanita">Wanita</option>
              </select>
            </div>
            <div>
              <label style={labelStyle}>Tempat Lahir</label>
              <input name="tempatLahir" defaultValue={profile.tempatLahir} className="reksa-input" />
            </div>
            <div>
              <label style={labelStyle}>Tanggal Lahir</label>
              <input
                type="date"
                name="tanggalLahir"
                defaultValue={profile.tanggalLahir ? profile.tanggalLahir.split("T")[0] : ""}
                className="reksa-input"
              />
            </div>
            <div>
              <label style={labelStyle}>NIK (KTP)</label>
              <input name="nik" defaultValue={profile.nik} className="reksa-input" />
            </div>
            <div>
              <label style={labelStyle}>Pendidikan Terakhir</label>
              <input name="pendidikanTerakhir" defaultValue={profile.pendidikanTerakhir} placeholder="Mis: S3 Manajemen" className="reksa-input" />
            </div>
            <div>
              <label style={labelStyle}>Prodi Keilmuan</label>
              <input name="prodiKeilmuan" defaultValue={profile.prodiKeilmuan} className="reksa-input" />
            </div>
            <div className="md:col-span-2 lg:col-span-3">
              <label style={labelStyle}>Alamat Rumah</label>
              <textarea name="alamatRumah" defaultValue={profile.alamatRumah} className="reksa-input" rows={2} />
            </div>
          </div>
        </div>

        <div className="md-card" style={sectionStyle}>
          <h3 style={titleStyle}>Scan Tanda Tangan (Format PNG Transparan)</h3>
          <div className="flex flex-col sm:flex-row gap-4 sm:items-center">
            <div
              style={{
                width: 136,
                height: 84,
                border: "1px dashed var(--md-outline)",
                borderRadius: 12,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                overflow: "hidden",
                background: "var(--md-surface-2)",
                flexShrink: 0,
              }}
            >
              {profile.scanTtdUrl ? (
                <img src={profile.scanTtdUrl} alt="TTD" style={{ maxWidth: "100%", maxHeight: "100%", objectFit: "contain" }} />
              ) : (
                <span style={{ fontSize: 11, color: "var(--md-on-surface-variant)", textAlign: "center" }}>Belum ada TTD</span>
              )}
            </div>
            <div style={{ flex: 1 }}>
              <input type="file" onChange={handleFileChange} accept="image/png" className="reksa-input" style={{ padding: 8 }} />
              <p style={{ fontSize: 11.5, color: "var(--md-on-surface-variant)", marginTop: 6, marginBottom: 0 }}>
                {ttdFile ? `File siap diunggah: ${ttdFile.name}` : "Upload file PNG baru untuk mengganti TTD lama. Ukuran maks: 2 MB."}
              </p>
            </div>
          </div>
        </div>

        <div className="md-card" style={sectionStyle}>
          <h3 style={titleStyle}>Riwayat Pendidikan Formal</h3>
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", minWidth: 600, borderCollapse: "collapse" }}>
              <thead>
                <tr style={{ background: "var(--md-surface-2)", fontSize: 12, color: "var(--md-on-surface-variant)" }}>
                  <th style={{ padding: 12, textAlign: "left" }}>Jenjang</th>
                  <th style={{ padding: 12, textAlign: "left" }}>Nama Perguruan Tinggi</th>
                  <th style={{ padding: 12, textAlign: "left" }}>Tahun Lulus</th>
                  <th style={{ padding: 12, textAlign: "left" }}>Bidang Ilmu / Prodi</th>
                </tr>
              </thead>
              <tbody>
                {["s1", "s2", "s3"].map((j) => (
                  <tr key={j} style={{ borderBottom: "1px solid var(--md-outline-variant)" }}>
                    <td style={{ padding: 10, fontWeight: 700, fontSize: 13, textTransform: "uppercase", color: "var(--md-on-surface)" }}>{j}</td>
                    <td style={{ padding: 10 }}>
                      <input name={`${j}_kampus`} defaultValue={profile.riwayatPendidikan?.[j]?.kampus} className="reksa-input" placeholder="Kampus..." />
                    </td>
                    <td style={{ padding: 10 }}>
                      <input name={`${j}_tahun`} defaultValue={profile.riwayatPendidikan?.[j]?.tahunLulus} className="reksa-input" placeholder="20XX" />
                    </td>
                    <td style={{ padding: 10 }}>
                      <input name={`${j}_prodi`} defaultValue={profile.riwayatPendidikan?.[j]?.prodi} className="reksa-input" placeholder="Prodi..." />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {jenisPenilai === "Akademisi" && (
          <div className="md-card" style={sectionStyle}>
            <h3 style={titleStyle}>Data Akademik & Pengalaman Mengajar</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4" style={{ marginBottom: 18 }}>
              <div>
                <label style={labelStyle}>Nama PT Homebase</label>
                <input name="namaPT" defaultValue={profile.namaPT} className="reksa-input" />
              </div>
              <div>
                <label style={labelStyle}>Alamat PT</label>
                <input name="alamatPT" defaultValue={profile.alamatPT} className="reksa-input" />
              </div>
            </div>

            <label style={labelStyle}>Pengalaman Mengajar / Asesmen (5 Terakhir)</label>
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", minWidth: 600, borderCollapse: "collapse" }}>
                <thead>
                  <tr style={{ background: "var(--md-primary-container)", color: "var(--md-on-primary-container)", fontSize: 12 }}>
                    <th style={{ padding: 12, textAlign: "left" }}>Mata Kuliah / Bidang</th>
                    <th style={{ padding: 12, textAlign: "left" }}>Institusi</th>
                    <th style={{ padding: 12, textAlign: "left" }}>Tahun</th>
                  </tr>
                </thead>
                <tbody>
                  {[1, 2, 3, 4, 5].map((i) => (
                    <tr key={i} style={{ borderBottom: "1px solid var(--md-outline-variant)" }}>
                      <td style={{ padding: 10 }}>
                        <input name={`mk_${i}`} defaultValue={profile.pengalamanMengajar?.[i - 1]?.mataKuliah} className="reksa-input" placeholder="Matkul..." />
                      </td>
                      <td style={{ padding: 10 }}>
                        <input name={`inst_${i}`} defaultValue={profile.pengalamanMengajar?.[i - 1]?.institusi} className="reksa-input" placeholder="Kampus/Lembaga..." />
                      </td>
                      <td style={{ padding: 10 }}>
                        <input name={`tahun_mk_${i}`} defaultValue={profile.pengalamanMengajar?.[i - 1]?.tahun} className="reksa-input" placeholder="20XX" />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {jenisPenilai === "Praktisi" && (
          <div className="md-card" style={sectionStyle}>
            <h3 style={titleStyle}>Data Pekerjaan & Pengalaman Industri</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4" style={{ marginBottom: 18 }}>
              <div>
                <label style={labelStyle}>Pekerjaan / Jabatan Saat Ini</label>
                <input name="pekerjaan" defaultValue={profile.pekerjaan} className="reksa-input" />
              </div>
              <div>
                <label style={labelStyle}>Instansi / Perusahaan</label>
                <input name="instansiKerja" defaultValue={profile.instansiKerja} className="reksa-input" />
              </div>
              <div>
                <label style={labelStyle}>Telp Kantor</label>
                <input name="telpKantor" defaultValue={profile.telpKantor} className="reksa-input" />
              </div>
            </div>

            <label style={labelStyle}>Pengalaman Industri (3 Terakhir)</label>
            <div style={{ overflowX: "auto", marginBottom: 18 }}>
              <table style={{ width: "100%", minWidth: 600, borderCollapse: "collapse" }}>
                <thead>
                  <tr style={{ background: "var(--md-success-container)", color: "var(--md-success)", fontSize: 12 }}>
                    <th style={{ padding: 12, textAlign: "left" }}>Nama Perusahaan</th>
                    <th style={{ padding: 12, textAlign: "left" }}>Posisi / Jabatan</th>
                    <th style={{ padding: 12, textAlign: "left" }}>Tahun</th>
                  </tr>
                </thead>
                <tbody>
                  {[1, 2, 3].map((i) => (
                    <tr key={i} style={{ borderBottom: "1px solid var(--md-outline-variant)" }}>
                      <td style={{ padding: 10 }}>
                        <input name={`pt_${i}`} defaultValue={profile.pengalamanIndustri?.[i - 1]?.perusahaan} className="reksa-input" placeholder="Perusahaan..." />
                      </td>
                      <td style={{ padding: 10 }}>
                        <input name={`pos_${i}`} defaultValue={profile.pengalamanIndustri?.[i - 1]?.posisi} className="reksa-input" placeholder="Posisi..." />
                      </td>
                      <td style={{ padding: 10 }}>
                        <input name={`tahun_pt_${i}`} defaultValue={profile.pengalamanIndustri?.[i - 1]?.tahun} className="reksa-input" placeholder="20XX - 20XX" />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <label style={labelStyle}>Sertifikasi Profesi (3 Terakhir)</label>
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", minWidth: 600, borderCollapse: "collapse" }}>
                <thead>
                  <tr style={{ background: "var(--md-warning-container)", color: "var(--md-warning)", fontSize: 12 }}>
                    <th style={{ padding: 12, textAlign: "left" }}>Nama Sertifikasi</th>
                    <th style={{ padding: 12, textAlign: "left" }}>Lembaga Penerbit</th>
                    <th style={{ padding: 12, textAlign: "left" }}>Tahun</th>
                  </tr>
                </thead>
                <tbody>
                  {[1, 2, 3].map((i) => (
                    <tr key={i} style={{ borderBottom: "1px solid var(--md-outline-variant)" }}>
                      <td style={{ padding: 10 }}>
                        <input name={`cert_${i}`} defaultValue={profile.sertifikasiProfesi?.[i - 1]?.namaSertifikat} className="reksa-input" placeholder="Nama Sertifikat..." />
                      </td>
                      <td style={{ padding: 10 }}>
                        <input name={`lembaga_${i}`} defaultValue={profile.sertifikasiProfesi?.[i - 1]?.lembaga} className="reksa-input" placeholder="Lembaga..." />
                      </td>
                      <td style={{ padding: 10 }}>
                        <input name={`tahun_cert_${i}`} defaultValue={profile.sertifikasiProfesi?.[i - 1]?.tahun} className="reksa-input" placeholder="20XX" />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        <div className="md-card" style={sectionStyle}>
          <h3 style={titleStyle}>Asosiasi Profesi & Keahlian</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <label style={labelStyle}>Bidang Keahlian Spesifik</label>
              <input name="bidangKeahlianKerja" defaultValue={profile.bidangKeahlianKerja} placeholder="Mis: Akuntansi / SDM" className="reksa-input" />
            </div>
            <div>
              <label style={labelStyle}>Nama Asosiasi</label>
              <input name="namaAsosiasi" defaultValue={profile.namaAsosiasi} className="reksa-input" />
            </div>
            <div>
              <label style={labelStyle}>No. Anggota</label>
              <input name="noAnggotaAsosiasi" defaultValue={profile.noAnggotaAsosiasi} className="reksa-input" />
            </div>
            <div>
              <label style={labelStyle}>Jabatan di Asosiasi</label>
              <input name="jabatanAsosiasi" defaultValue={profile.jabatanAsosiasi} className="reksa-input" />
            </div>
            <div>
              <label style={labelStyle}>Telp / Fax Asosiasi</label>
              <input name="telpFaxAsosiasi" defaultValue={profile.telpFaxAsosiasi} className="reksa-input" />
            </div>
            <div className="md:col-span-2">
              <label style={labelStyle}>Alamat Asosiasi</label>
              <input name="alamatAsosiasi" defaultValue={profile.alamatAsosiasi} className="reksa-input" />
            </div>
          </div>
        </div>

        <div style={{ display: "flex", justifyContent: "flex-end", gap: 12, marginTop: 20 }}>
          <button
            type="submit"
            disabled={saving}
            className="reksa-btn reksa-btn-primary"
            style={{ minHeight: 44, padding: "0 28px", fontSize: 13.5 }}
          >
            {saving ? "Menyimpan..." : "Simpan Biodata Profil"}
          </button>
        </div>
      </form>
    </div>
  );
}
