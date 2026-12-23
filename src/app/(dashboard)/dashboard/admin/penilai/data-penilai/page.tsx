"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertNotice, PageHero } from "@/components/dashboard/UIComponents";
import { useFeedback } from "@/components/dashboard/FeedbackProvider";

type PenilaiData = {
  _id: string;
  username: string;
  name: string;
  email: string;
  status: string;
  profile: any;
  klasters: any[];
};

type KlasterData = {
  _id: string;
  id?: string;
  nama?: string;
  namaKlaster: string;
  kodeKlaster: string;
};

export default function ManajemenPenilaiPage() {
  const { toast, confirm } = useFeedback();
  const queryClient = useQueryClient();
  const [message, setMessage] = useState("");

  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState<PenilaiData | null>(null);
  const [showMappingModal, setShowMappingModal] = useState<PenilaiData | null>(null);
  const [activeTab, setActiveTab] = useState("dasar");

  const {
    data: penilaiList = [],
    isLoading: loading,
    error: queryError,
  } = useQuery({
    queryKey: ["admin_penilai_list"],
    queryFn: async () => {
      const res = await fetch("/api/admin/penilai");
      if (!res.ok) throw new Error("Gagal mengambil data penilai");
      const json = await res.json();
      return (json.data || []) as PenilaiData[];
    },
  });

  const { data: klasterList = [] } = useQuery({
    queryKey: ["akademik_klaster_list"],
    queryFn: async () => {
      const res = await fetch("/api/akademik/klaster");
      if (!res.ok) throw new Error("Gagal mengambil daftar klaster");
      const json = await res.json();
      return (json || []) as KlasterData[];
    },
    staleTime: 5 * 60_000,
  });

  const error = queryError instanceof Error ? queryError.message : "";
  const fetchData = () => queryClient.invalidateQueries({ queryKey: ["admin_penilai_list"] });

  const showSuccess = (msg: string) => {
    setMessage(msg);
    toast.success(msg);
    setTimeout(() => setMessage(""), 5000);
    fetchData();
  };

  const handleToggleStatus = async (id: string, currentStatus: string) => {
    const newStatus = currentStatus === "aktif" ? "nonaktif" : "aktif";
    const ok = await confirm({
      title: newStatus === "aktif" ? "Aktifkan Penilai" : "Nonaktifkan Penilai",
      message: `Yakin ingin meng${newStatus}kan penilai ini?`,
      confirmLabel: newStatus === "aktif" ? "Aktifkan" : "Nonaktifkan",
      tone: newStatus === "aktif" ? "primary" : "danger",
    });
    if (!ok) return;

    try {
      const res = await fetch(`/api/admin/penilai/${id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      if (!res.ok) throw new Error("Gagal mengubah status");
      showSuccess(`Status penilai berhasil diubah menjadi ${newStatus}`);
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const handleAddSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const data = Object.fromEntries(formData.entries());

    try {
      const res = await fetch("/api/admin/penilai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message || "Gagal menambah penilai");

      setShowAddModal(false);
      showSuccess("Penilai berhasil ditambahkan");
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const handleEditSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!showEditModal) return;

    const formData = new FormData(e.currentTarget);
    const data = Object.fromEntries(formData.entries());

    try {
      const res = await fetch(`/api/admin/penilai/${showEditModal._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message || "Gagal mengupdate profil penilai");

      setShowEditModal(null);
      showSuccess("Profil penilai berhasil diperbarui");
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const handleMappingSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!showMappingModal) return;

    const formData = new FormData(e.currentTarget);
    const klasterIds = formData.getAll("klasterIds");

    try {
      const res = await fetch(`/api/admin/penilai/${showMappingModal._id}/mapping`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ klasterIds }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message || "Gagal update mapping");

      setShowMappingModal(null);
      showSuccess("Mapping klaster berhasil diperbarui");
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const modalOverlayStyle: React.CSSProperties = {
    position: "fixed",
    inset: 0,
    zIndex: 9999,
    background: "rgba(4, 15, 34, 0.56)",
    backdropFilter: "blur(4px)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    padding: 16,
  };

  const modalContentStyle: React.CSSProperties = {
    width: "100%",
    maxWidth: 600,
    background: "var(--md-surface-1)",
    border: "1px solid var(--md-outline-variant)",
    borderRadius: 16,
    padding: 24,
    maxHeight: "90vh",
    overflowY: "auto",
    color: "var(--md-on-surface)",
    boxShadow: "var(--md-shadow-3)",
  };

  const labelStyle: React.CSSProperties = {
    display: "block",
    fontSize: 12,
    fontWeight: 600,
    color: "var(--md-on-surface-variant)",
    marginBottom: 4,
  };

  return (
    <div style={{ width: "100%" }}>
      <PageHero
        title="Daftar Penilai RPL"
        subtitle="Kelola data penilai dan mapping keahlian klaster yang akan ditugaskan ke asesi."
        tone="primary"
        rightContent={
          <button
            type="button"
            className="reksa-btn reksa-btn-primary"
            onClick={() => setShowAddModal(true)}
          >
            + Tambah Penilai
          </button>
        }
      />

      {message && <AlertNotice tone="success" message={message} />}
      {error && <AlertNotice tone="error" message={error} />}

      <div className="md-card" style={{ borderRadius: 14, overflow: "hidden" }}>
        {loading ? (
          <div style={{ padding: 36, textAlign: "center", color: "var(--md-on-surface-variant)" }}>
            Memuat data penilai...
          </div>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 900 }}>
              <thead>
                <tr style={{ background: "var(--md-surface-2)", borderBottom: "1px solid var(--md-outline-variant)", textAlign: "left" }}>
                  {["Penilai", "NIDN / Instansi", "Jenis Penilai", "Klaster Keahlian", "Status", "Aksi"].map((h, i) => (
                    <th
                      key={h}
                      style={{
                        padding: "12px 16px",
                        fontSize: 11.5,
                        fontWeight: 700,
                        textTransform: "uppercase",
                        letterSpacing: "0.04em",
                        color: "var(--md-on-surface-variant)",
                        textAlign: i === 5 ? "right" : "left",
                      }}
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {penilaiList.map((item) => (
                  <tr
                    key={item._id}
                    className="account-table-row"
                    style={{ borderBottom: "1px solid var(--md-outline-variant)" }}
                  >
                    <td style={{ padding: "14px 16px" }}>
                      <div style={{ fontWeight: 700, fontSize: 13.5, color: "var(--md-on-surface)" }}>{item.name}</div>
                      <div style={{ fontSize: 12, color: "var(--md-on-surface-variant)" }}>{item.username}</div>
                    </td>
                    <td style={{ padding: "14px 16px" }}>
                      <div style={{ fontWeight: 600, fontSize: 13, color: "var(--md-on-surface)" }}>{item.profile?.nidn || "-"}</div>
                      <div style={{ fontSize: 12, color: "var(--md-on-surface-variant)" }}>{item.profile?.instansi || "-"}</div>
                    </td>
                    <td style={{ padding: "14px 16px" }}>
                      <span
                        style={{
                          padding: "3px 8px",
                          background: "var(--md-surface-2)",
                          color: "var(--md-on-surface-variant)",
                          borderRadius: 6,
                          fontSize: 11.5,
                          fontWeight: 600,
                        }}
                      >
                        {item.profile?.jenisPenilai || "Belum diset"}
                      </span>
                    </td>
                    <td style={{ padding: "14px 16px" }}>
                      <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                        {item.klasters.length > 0 ? (
                          item.klasters.map((k: any) => (
                            <span
                              key={k.klasterId}
                              style={{
                                padding: "3px 8px",
                                background: "var(--md-primary-container)",
                                color: "var(--md-on-primary-container)",
                                borderRadius: 6,
                                fontSize: 11,
                                fontWeight: 700,
                              }}
                            >
                              {k.namaKlaster}
                            </span>
                          ))
                        ) : (
                          <span style={{ fontSize: 12, color: "var(--md-on-surface-variant)" }}>Belum ada mapping</span>
                        )}
                      </div>
                    </td>
                    <td style={{ padding: "14px 16px" }}>
                      <span
                        style={{
                          padding: "3px 8px",
                          background: item.status === "aktif" ? "var(--md-success-container)" : "var(--md-error-container)",
                          color: item.status === "aktif" ? "var(--md-success)" : "var(--md-error)",
                          borderRadius: 6,
                          fontSize: 11,
                          fontWeight: 700,
                          textTransform: "uppercase",
                        }}
                      >
                        {item.status}
                      </span>
                    </td>
                    <td style={{ padding: "14px 16px", textAlign: "right" }}>
                      <div style={{ display: "flex", gap: 6, justifyContent: "flex-end", flexWrap: "wrap" }}>
                        <button
                          type="button"
                          onClick={() => setShowMappingModal(item)}
                          className="reksa-btn"
                          style={{
                            minHeight: 32,
                            padding: "0 11px",
                            fontSize: 12,
                            background: "var(--md-info-container)",
                            color: "var(--md-info)",
                          }}
                        >
                          Mapping
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setShowEditModal(item);
                            setActiveTab("dasar");
                          }}
                          className="reksa-btn reksa-btn-secondary"
                          style={{ minHeight: 32, padding: "0 11px", fontSize: 12 }}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleStatus(item._id, item.status)}
                          className={item.status === "aktif" ? "reksa-btn reksa-btn-danger" : "reksa-btn"}
                          style={{
                            minHeight: 32,
                            padding: "0 11px",
                            fontSize: 12,
                            ...(item.status !== "aktif"
                              ? { background: "var(--md-success-container)", color: "var(--md-success)" }
                              : {}),
                          }}
                        >
                          {item.status === "aktif" ? "Nonaktifkan" : "Aktifkan"}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {penilaiList.length === 0 && (
                  <tr>
                    <td colSpan={6} style={{ padding: 28, textAlign: "center", color: "var(--md-on-surface-variant)" }}>
                      Belum ada data penilai.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* MODAL TAMBAH */}
      {showAddModal && (
        <div style={modalOverlayStyle} onClick={() => setShowAddModal(false)}>
          <div style={modalContentStyle} onClick={(e) => e.stopPropagation()}>
            <h3 style={{ fontSize: 17, fontWeight: 700, marginBottom: 16 }}>Tambah Penilai Baru</h3>
            <form onSubmit={handleAddSubmit} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input name="namaLengkap" placeholder="Nama Lengkap" required className="reksa-input" />
                <input name="username" placeholder="Username (Login)" required className="reksa-input" />
                <input name="password" type="password" placeholder="Password Login" required className="reksa-input" />
                <input name="email" type="email" placeholder="Email (Opsional)" className="reksa-input" />
                <input name="nidn" placeholder="NIDN / NIK" className="reksa-input" />
                <input name="noHp" placeholder="No HP" className="reksa-input" />
                <select name="jenisPenilai" required className="reksa-input">
                  <option value="">Pilih Jenis Penilai</option>
                  <option value="Akademisi">Akademisi</option>
                  <option value="Praktisi">Praktisi</option>
                  <option value="Internal">Internal</option>
                  <option value="Eksternal">Eksternal</option>
                </select>
                <input name="instansi" placeholder="Instansi" className="reksa-input" />
              </div>
              <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 12 }}>
                <button type="button" onClick={() => setShowAddModal(false)} className="reksa-btn reksa-btn-secondary">
                  Batal
                </button>
                <button type="submit" className="reksa-btn reksa-btn-primary">
                  Simpan Penilai
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL EDIT */}
      {showEditModal && (
        <div style={modalOverlayStyle} onClick={() => setShowEditModal(null)}>
          <div style={{ ...modalContentStyle, maxWidth: 760 }} onClick={(e) => e.stopPropagation()}>
            <h3 style={{ fontSize: 17, fontWeight: 700, marginBottom: 14 }}>Edit Profil Penilai</h3>

            <div style={{ display: "flex", gap: 6, marginBottom: 18, borderBottom: "1px solid var(--md-outline-variant)", paddingBottom: 10, flexWrap: "wrap" }}>
              {[
                { key: "dasar", label: "Informasi Dasar" },
                { key: "biodata", label: "Biodata (F04/F05)" },
                { key: "riwayat", label: "Riwayat & Asosiasi" },
              ].map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setActiveTab(tab.key)}
                  className={activeTab === tab.key ? "reksa-btn reksa-btn-primary" : "reksa-btn reksa-btn-secondary"}
                  style={{ minHeight: 34, padding: "0 12px", fontSize: 12.5 }}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <form onSubmit={handleEditSubmit} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              {activeTab === "dasar" && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label style={labelStyle}>Nama Lengkap</label>
                    <input name="namaLengkap" defaultValue={showEditModal.name} required className="reksa-input" />
                  </div>
                  <div>
                    <label style={labelStyle}>Email</label>
                    <input name="email" type="email" defaultValue={showEditModal.email} className="reksa-input" />
                  </div>
                  <div>
                    <label style={labelStyle}>NIDN / NIK</label>
                    <input name="nidn" defaultValue={showEditModal.profile?.nidn} className="reksa-input" />
                  </div>
                  <div>
                    <label style={labelStyle}>No HP</label>
                    <input name="noHp" defaultValue={showEditModal.profile?.noHp} className="reksa-input" />
                  </div>
                  <div>
                    <label style={labelStyle}>Jenis Penilai</label>
                    <select name="jenisPenilai" defaultValue={showEditModal.profile?.jenisPenilai} required className="reksa-input">
                      <option value="">Pilih Jenis Penilai</option>
                      <option value="Akademisi">Akademisi</option>
                      <option value="Praktisi">Praktisi</option>
                      <option value="Internal">Internal</option>
                      <option value="Eksternal">Eksternal</option>
                    </select>
                  </div>
                  <div>
                    <label style={labelStyle}>Instansi</label>
                    <input name="instansi" defaultValue={showEditModal.profile?.instansi} className="reksa-input" />
                  </div>
                </div>
              )}

              {activeTab === "biodata" && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label style={labelStyle}>Jenis Kelamin</label>
                    <select name="jenisKelamin" defaultValue={showEditModal.profile?.jenisKelamin} className="reksa-input">
                      <option value="">Pilih</option>
                      <option value="Pria">Pria</option>
                      <option value="Wanita">Wanita</option>
                    </select>
                  </div>
                  <div>
                    <label style={labelStyle}>Tempat Lahir</label>
                    <input name="tempatLahir" defaultValue={showEditModal.profile?.tempatLahir} className="reksa-input" />
                  </div>
                  <div>
                    <label style={labelStyle}>Tanggal Lahir</label>
                    <input
                      type="date"
                      name="tanggalLahir"
                      defaultValue={showEditModal.profile?.tanggalLahir ? showEditModal.profile.tanggalLahir.split("T")[0] : ""}
                      className="reksa-input"
                    />
                  </div>
                  <div>
                    <label style={labelStyle}>NIK</label>
                    <input name="nik" defaultValue={showEditModal.profile?.nik} className="reksa-input" />
                  </div>
                  <div>
                    <label style={labelStyle}>Pendidikan Terakhir</label>
                    <input name="pendidikanTerakhir" defaultValue={showEditModal.profile?.pendidikanTerakhir} placeholder="Mis: S3 Manajemen" className="reksa-input" />
                  </div>
                  <div>
                    <label style={labelStyle}>Prodi Keilmuan</label>
                    <input name="prodiKeilmuan" defaultValue={showEditModal.profile?.prodiKeilmuan} className="reksa-input" />
                  </div>
                  <div className="sm:col-span-2">
                    <label style={labelStyle}>Alamat Rumah</label>
                    <textarea name="alamatRumah" defaultValue={showEditModal.profile?.alamatRumah} className="reksa-input" rows={2} />
                  </div>
                </div>
              )}

              {activeTab === "riwayat" && (
                <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                  <div style={{ background: "var(--md-surface-2)", padding: 16, borderRadius: 12, border: "1px solid var(--md-outline-variant)" }}>
                    <h4 style={{ fontSize: 13.5, fontWeight: 700, marginBottom: 12, color: "var(--md-on-surface)" }}>
                      Asosiasi Profesi & Keahlian
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="sm:col-span-2">
                        <label style={labelStyle}>Bidang Keahlian Kerja (Spesifik)</label>
                        <input name="bidangKeahlianKerja" defaultValue={showEditModal.profile?.bidangKeahlianKerja} className="reksa-input" />
                      </div>
                      <div>
                        <label style={labelStyle}>Nama Asosiasi</label>
                        <input name="namaAsosiasi" defaultValue={showEditModal.profile?.namaAsosiasi} className="reksa-input" />
                      </div>
                      <div>
                        <label style={labelStyle}>No Anggota</label>
                        <input name="noAnggotaAsosiasi" defaultValue={showEditModal.profile?.noAnggotaAsosiasi} className="reksa-input" />
                      </div>
                      <div>
                        <label style={labelStyle}>Jabatan di Asosiasi</label>
                        <input name="jabatanAsosiasi" defaultValue={showEditModal.profile?.jabatanAsosiasi} className="reksa-input" />
                      </div>
                      <div>
                        <label style={labelStyle}>Telp / Fax Asosiasi</label>
                        <input name="telpFaxAsosiasi" defaultValue={showEditModal.profile?.telpFaxAsosiasi} className="reksa-input" />
                      </div>
                      <div className="sm:col-span-2">
                        <label style={labelStyle}>Alamat Asosiasi</label>
                        <input name="alamatAsosiasi" defaultValue={showEditModal.profile?.alamatAsosiasi} className="reksa-input" />
                      </div>
                    </div>
                  </div>
                  <p style={{ fontSize: 12, color: "var(--md-on-surface-variant)", margin: 0 }}>
                    Untuk kelengkapan Riwayat Pendidikan (S1–S3), Pengalaman Mengajar, Pekerjaan Praktisi, dan Upload TTD, penilai dapat melengkapinya melalui menu <strong>Biodata Profil</strong>.
                  </p>
                </div>
              )}

              {/* Hidden fields for unrendered tabs so FormData captures them */}
              <div style={{ display: "none" }}>
                {activeTab !== "dasar" && (
                  <>
                    <input name="namaLengkap" defaultValue={showEditModal.name} />
                    <input name="email" defaultValue={showEditModal.email} />
                    <input name="nidn" defaultValue={showEditModal.profile?.nidn} />
                    <input name="noHp" defaultValue={showEditModal.profile?.noHp} />
                    <input name="jenisPenilai" defaultValue={showEditModal.profile?.jenisPenilai} />
                    <input name="instansi" defaultValue={showEditModal.profile?.instansi} />
                  </>
                )}
                {activeTab !== "biodata" && (
                  <>
                    <input name="jenisKelamin" defaultValue={showEditModal.profile?.jenisKelamin} />
                    <input name="tempatLahir" defaultValue={showEditModal.profile?.tempatLahir} />
                    <input name="tanggalLahir" defaultValue={showEditModal.profile?.tanggalLahir ? showEditModal.profile.tanggalLahir.split("T")[0] : ""} />
                    <input name="nik" defaultValue={showEditModal.profile?.nik} />
                    <input name="pendidikanTerakhir" defaultValue={showEditModal.profile?.pendidikanTerakhir} />
                    <input name="prodiKeilmuan" defaultValue={showEditModal.profile?.prodiKeilmuan} />
                    <textarea name="alamatRumah" defaultValue={showEditModal.profile?.alamatRumah} />
                  </>
                )}
                {activeTab !== "riwayat" && (
                  <>
                    <input name="bidangKeahlianKerja" defaultValue={showEditModal.profile?.bidangKeahlianKerja} />
                    <input name="namaAsosiasi" defaultValue={showEditModal.profile?.namaAsosiasi} />
                    <input name="noAnggotaAsosiasi" defaultValue={showEditModal.profile?.noAnggotaAsosiasi} />
                    <input name="jabatanAsosiasi" defaultValue={showEditModal.profile?.jabatanAsosiasi} />
                    <input name="telpFaxAsosiasi" defaultValue={showEditModal.profile?.telpFaxAsosiasi} />
                    <input name="alamatAsosiasi" defaultValue={showEditModal.profile?.alamatAsosiasi} />
                  </>
                )}
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 12 }}>
                <button type="button" onClick={() => setShowEditModal(null)} className="reksa-btn reksa-btn-secondary">
                  Batal
                </button>
                <button type="submit" className="reksa-btn reksa-btn-primary">
                  Update Profil
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL MAPPING */}
      {showMappingModal && (
        <div style={modalOverlayStyle} onClick={() => setShowMappingModal(null)}>
          <div style={modalContentStyle} onClick={(e) => e.stopPropagation()}>
            <h3 style={{ fontSize: 17, fontWeight: 700, marginBottom: 6 }}>Mapping Keahlian Klaster</h3>
            <p style={{ fontSize: 13, color: "var(--md-on-surface-variant)", marginBottom: 14 }}>
              Pilih klaster yang relevan dengan keahlian <strong>{showMappingModal.name}</strong>.
            </p>
            <form onSubmit={handleMappingSubmit} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div style={{ maxHeight: 300, overflowY: "auto", border: "1px solid var(--md-outline-variant)", borderRadius: 12, padding: "4px 12px", background: "var(--md-surface-2)" }}>
                {klasterList.length > 0 ? (
                  klasterList.map((k: any) => {
                    const isChecked = showMappingModal.klasters.some((mk: any) => mk.klasterId === k.id);
                    return (
                      <label
                        key={k.id}
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: 10,
                          padding: "10px 0",
                          cursor: "pointer",
                          borderBottom: "1px solid var(--md-outline-variant)",
                        }}
                      >
                        <input
                          type="checkbox"
                          name="klasterIds"
                          value={k.id}
                          defaultChecked={isChecked}
                          style={{ width: 16, height: 16 }}
                        />
                        <span style={{ fontSize: 13, fontWeight: 600, color: "var(--md-on-surface)" }}>{k.nama}</span>
                      </label>
                    );
                  })
                ) : (
                  <p style={{ fontSize: 13, color: "var(--md-on-surface-variant)", textAlign: "center", padding: 16 }}>
                    Gagal memuat klaster atau klaster kosong.
                  </p>
                )}
              </div>
              <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 10 }}>
                <button type="button" onClick={() => setShowMappingModal(null)} className="reksa-btn reksa-btn-secondary">
                  Batal
                </button>
                <button type="submit" className="reksa-btn reksa-btn-primary">
                  Simpan Mapping
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
