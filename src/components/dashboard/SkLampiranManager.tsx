"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useFeedback } from "@/components/dashboard/FeedbackProvider";
import { TEAM_KATEGORI_LABELS, type TeamKategori } from "@/lib/rpl-sk";

export function SkLampiranManager({
  sk,
  isFinal,
  onRefresh,
}: {
  sk: any;
  isFinal: boolean;
  onRefresh: () => void;
}) {
  if (!sk) return null;

  if (sk.skType === "SK_PEDOMAN_INSTITUSI" || sk.skType === "SK_PEDOMAN_PRODI") {
    return <LampiranPedoman sk={sk} isFinal={isFinal} />;
  }

  if (sk.skType === "SK_PENGELOLA_RPL") {
    return <LampiranTimPengelola sk={sk} isFinal={isFinal} onRefresh={onRefresh} />;
  }

  if (sk.skType === "SK_PENETAPAN_KLASTER_MATKUL") {
    return <LampiranKlasterMatkul sk={sk} />;
  }

  if (sk.skType === "SK_KEAHLIAN_PENILAI" || sk.skType === "SK_PENILAI_RPL") {
    return <LampiranPenilaiSelector sk={sk} isFinal={isFinal} onRefresh={onRefresh} />;
  }

  if (sk.skType === "SK_PENUGASAN_PENILAI") {
    return <LampiranPenugasan sk={sk} />;
  }

  return (
    <div style={{ fontSize: 13, color: "var(--md-on-surface-variant)" }}>
      Lampiran untuk tipe SK ini disusun otomatis saat proses finalisasi / preview cetak.
    </div>
  );
}

function LampiranPedoman({ sk, isFinal }: { sk: any; isFinal: boolean }) {
  const { toast, confirm } = useFeedback();
  const [lampiran, setLampiran] = useState<any[]>([]);
  const [title, setTitle] = useState("");
  const [url, setUrl] = useState("");
  const [saving, setSaving] = useState(false);

  const fetchLampiran = async () => {
    const res = await fetch(`/api/admin/sk-generator/${sk._id}`);
    if (res.ok) {
      const json = await res.json();
      setLampiran(json.data.lampiran || []);
    }
  };

  useEffect(() => {
    fetchLampiran();
  }, [sk._id]);

  const handleAdd = async () => {
    if (!title.trim() || !url.trim()) {
      toast.warning("Judul dan URL wajib diisi.");
      return;
    }
    if (!url.startsWith("http://") && !url.startsWith("https://")) {
      toast.warning("URL harus diawali http:// atau https://");
      return;
    }
    try {
      setSaving(true);
      const res = await fetch(`/api/admin/sk-generator/${sk._id}/lampiran`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: title.trim(), fileUrl: url.trim(), lampiranType: "PEDOMAN_FILE" }),
      });
      if (!res.ok) throw new Error(await res.text());
      setTitle("");
      setUrl("");
      toast.success("Lampiran pedoman ditambahkan.");
      fetchLampiran();
    } catch (e: any) {
      toast.error("Gagal menambah lampiran: " + e.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    const ok = await confirm({
      title: "Hapus Lampiran?",
      message: "Tautan dokumen pedoman ini akan dihapus dari SK.",
      confirmLabel: "Hapus",
      tone: "danger",
    });
    if (!ok) return;
    const res = await fetch(`/api/admin/sk-generator/${sk._id}/lampiran?lampiranId=${id}`, { method: "DELETE" });
    if (res.ok) {
      toast.success("Lampiran dihapus.");
      fetchLampiran();
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      {!isFinal && (
        <div
          style={{
            padding: 14,
            background: "var(--md-surface-2)",
            borderRadius: 10,
            border: "1px solid var(--md-outline-variant)",
            display: "flex",
            flexDirection: "column",
            gap: 8,
          }}
        >
          <p style={{ fontSize: 12, color: "var(--md-on-surface-variant)", margin: 0 }}>
            Tautkan dokumen pedoman resmi yang berlaku pada periode ini (misal Google Drive PDF).
          </p>
          <input
            type="text"
            placeholder="Judul Dokumen Pedoman"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="reksa-input"
          />
          <input
            type="url"
            placeholder="https://drive.google.com/..."
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            className="reksa-input"
          />
          <button type="button" onClick={handleAdd} disabled={saving} className="reksa-btn reksa-btn-primary">
            {saving ? "Menyimpan..." : "Tambah Lampiran Pedoman"}
          </button>
        </div>
      )}

      {lampiran.length > 0 ? (
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {lampiran.map((l) => (
            <div
              key={l._id}
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: 10,
                padding: "10px 12px",
                border: "1px solid var(--md-outline-variant)",
                borderRadius: 10,
                background: "var(--md-surface-1)",
              }}
            >
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: 13, fontWeight: 700, color: "var(--md-on-surface)" }}>{l.title}</div>
                <a
                  href={l.fileUrl}
                  target="_blank"
                  rel="noreferrer"
                  style={{ fontSize: 12, color: "var(--md-primary)", textDecoration: "underline" }}
                >
                  Buka Dokumen ↗
                </a>
              </div>
              {!isFinal && (
                <button
                  type="button"
                  onClick={() => handleDelete(l._id)}
                  className="reksa-btn"
                  style={{
                    minHeight: 30,
                    padding: "0 10px",
                    fontSize: 11.5,
                    background: "var(--md-error-container)",
                    color: "var(--md-error)",
                  }}
                >
                  Hapus
                </button>
              )}
            </div>
          ))}
        </div>
      ) : (
        <div style={{ fontSize: 13, color: "var(--md-on-surface-variant)", textAlign: "center", padding: 14 }}>
          Belum ada tautan pedoman.
        </div>
      )}
    </div>
  );
}

function LampiranTimPengelola({
  sk,
  isFinal,
  onRefresh,
}: {
  sk: any;
  isFinal: boolean;
  onRefresh: () => void;
}) {
  const { toast, confirm } = useFeedback();
  const [activeTab, setActiveTab] = useState<"TIM_RPL" | "TIM_PENILAI" | "KOMITE_RPL">("TIM_RPL");
  const [team, setTeam] = useState<any[]>([]);
  const [kategori, setKategori] = useState<TeamKategori>("TIM_RPL");
  const [nama, setNama] = useState("");
  const [nidnNip, setNidnNip] = useState("");
  const [jabatan, setJabatan] = useState("");
  const [unsur, setUnsur] = useState("");
  const [saving, setSaving] = useState(false);

  const fetchTeam = async () => {
    const res = await fetch(`/api/admin/rpl-period-team?periodId=${sk.periodId}`);
    if (res.ok) {
      const json = await res.json();
      setTeam(json.data || []);
    }
  };

  useEffect(() => {
    fetchTeam();
  }, [sk.periodId]);

  const handleTabChange = (tab: "TIM_RPL" | "TIM_PENILAI" | "KOMITE_RPL") => {
    setActiveTab(tab);
    if (tab === "KOMITE_RPL") setKategori("KOMITE_RPL");
    if (tab === "TIM_RPL") setKategori("TIM_RPL");
  };

  const handleAdd = async () => {
    if (!nama.trim() || !jabatan.trim()) {
      toast.warning("Nama dan jabatan dalam tim wajib diisi.");
      return;
    }
    try {
      setSaving(true);
      const res = await fetch(`/api/admin/rpl-period-team`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          periodId: sk.periodId,
          kategori,
          nama: nama.trim(),
          nidnNip: nidnNip.trim(),
          jabatanDalamTim: jabatan.trim(),
          unsur: unsur.trim(),
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message);
      setNama("");
      setNidnNip("");
      setJabatan("");
      setUnsur("");
      toast.success("Anggota berhasil ditambahkan.");
      fetchTeam();
    } catch (e: any) {
      toast.error("Gagal: " + e.message);
    } finally {
      setSaving(false);
    }
  };

  const handleCopyPrevious = async () => {
    try {
      setSaving(true);
      const res = await fetch(`/api/admin/rpl-period-team`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ periodId: sk.periodId }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message);
      toast.success(json.message);
      fetchTeam();
    } catch (e: any) {
      toast.error(e.message || "Gagal menyalin tim.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    const ok = await confirm({
      title: "Hapus Anggota?",
      message: "Hapus anggota ini dari susunan SK Pengelola RPL periode berjalan?",
      confirmLabel: "Hapus",
      tone: "danger",
    });
    if (!ok) return;
    const res = await fetch(`/api/admin/rpl-period-team/${id}`, { method: "DELETE" });
    if (res.ok) {
      toast.success("Anggota dihapus.");
      fetchTeam();
    }
  };

  const filteredTeam =
    activeTab === "KOMITE_RPL"
      ? team.filter((t) => t.kategori === "KOMITE_RPL")
      : team.filter((t) => t.kategori !== "KOMITE_RPL");

  const tabBtnStyle = (active: boolean): React.CSSProperties => ({
    padding: "7px 12px",
    borderRadius: 8,
    fontSize: 12,
    fontWeight: 700,
    cursor: "pointer",
    border: active ? "1px solid var(--md-primary)" : "1px solid var(--md-outline-variant)",
    background: active ? "var(--md-primary)" : "var(--md-surface-2)",
    color: active ? "var(--md-on-primary)" : "var(--md-on-surface-variant)",
    flex: "1 1 auto",
  });

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      <p style={{ fontSize: 12, color: "var(--md-on-surface-variant)", margin: 0, lineHeight: 1.5 }}>
        Susunan Pengelola RPL terdiri atas Tim RPL, Tim Penilai (dipilih dari daftar penilai), dan Komite RPL.
      </p>

      <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
        <button type="button" style={tabBtnStyle(activeTab === "TIM_RPL")} onClick={() => handleTabChange("TIM_RPL")}>
          I. Tim RPL ({team.filter((t) => t.kategori !== "KOMITE_RPL").length})
        </button>
        <button
          type="button"
          style={tabBtnStyle(activeTab === "TIM_PENILAI")}
          onClick={() => handleTabChange("TIM_PENILAI")}
        >
          II. Tim Penilai
        </button>
        <button
          type="button"
          style={tabBtnStyle(activeTab === "KOMITE_RPL")}
          onClick={() => handleTabChange("KOMITE_RPL")}
        >
          III. Komite RPL ({team.filter((t) => t.kategori === "KOMITE_RPL").length})
        </button>
      </div>

      {activeTab === "TIM_PENILAI" ? (
        <LampiranPenilaiSelector sk={sk} isFinal={isFinal} onRefresh={onRefresh} />
      ) : (
        <>
          {!isFinal && (
            <div
              style={{
                padding: 14,
                background: "var(--md-surface-2)",
                borderRadius: 10,
                border: "1px solid var(--md-outline-variant)",
                display: "flex",
                flexDirection: "column",
                gap: 8,
              }}
            >
              {activeTab === "TIM_RPL" && (
                <select
                  value={kategori}
                  onChange={(e) => setKategori(e.target.value as TeamKategori)}
                  className="reksa-input"
                >
                  <option value="PENGARAH">Pengarah</option>
                  <option value="KOORDINATOR_RPL">Koordinator RPL</option>
                  <option value="SEKRETARIS">Sekretaris</option>
                  <option value="TIM_RPL">Anggota Tim RPL (Fasilitator / SIERRA / PDDikti)</option>
                </select>
              )}
              <input
                type="text"
                placeholder="Nama Lengkap & Gelar"
                value={nama}
                onChange={(e) => setNama(e.target.value)}
                className="reksa-input"
              />
              <input
                type="text"
                placeholder="NIDN / NIP / NUPTK (opsional)"
                value={nidnNip}
                onChange={(e) => setNidnNip(e.target.value)}
                className="reksa-input"
              />
              <input
                type="text"
                placeholder={
                  activeTab === "KOMITE_RPL"
                    ? "Jabatan dalam Komite (misal: Ketua / Anggota)"
                    : "Jabatan dalam Tim (misal: Ketua / Admin SIERRA)"
                }
                value={jabatan}
                onChange={(e) => setJabatan(e.target.value)}
                className="reksa-input"
              />
              <input
                type="text"
                placeholder="Jabatan Struktural / Unsur (misal: Wakil Ketua I, Kaprodi)"
                value={unsur}
                onChange={(e) => setUnsur(e.target.value)}
                className="reksa-input"
              />
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <button
                  type="button"
                  onClick={handleAdd}
                  disabled={saving}
                  className="reksa-btn reksa-btn-primary"
                  style={{ flex: 1 }}
                >
                  {saving ? "Menyimpan..." : "Tambah Anggota"}
                </button>
                <button
                  type="button"
                  onClick={handleCopyPrevious}
                  disabled={saving}
                  className="reksa-btn reksa-btn-secondary"
                >
                  Salin Periode Lalu
                </button>
              </div>
            </div>
          )}

          {filteredTeam.length > 0 ? (
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", fontSize: 12, borderCollapse: "collapse" }}>
                <thead>
                  <tr style={{ borderBottom: "1px solid var(--md-outline-variant)", textAlign: "left" }}>
                    <th style={{ padding: 8 }}>Nama & Kategori</th>
                    <th style={{ padding: 8 }}>Jabatan</th>
                    {!isFinal && <th style={{ padding: 8, textAlign: "right" }}>Aksi</th>}
                  </tr>
                </thead>
                <tbody>
                  {filteredTeam.map((t) => (
                    <tr key={t._id} style={{ borderBottom: "1px solid var(--md-outline-variant)" }}>
                      <td style={{ padding: 8 }}>
                        <div style={{ fontWeight: 700, color: "var(--md-on-surface)" }}>{t.nama}</div>
                        <div style={{ fontSize: 11, color: "var(--md-on-surface-variant)" }}>
                          {TEAM_KATEGORI_LABELS[(t.kategori as TeamKategori) || "TIM_RPL"] || "Tim RPL"}
                          {t.nidnNip ? ` · ${t.nidnNip}` : ""}
                        </div>
                      </td>
                      <td style={{ padding: 8 }}>
                        <div style={{ fontWeight: 600 }}>{t.jabatanDalamTim}</div>
                        {t.unsur && (
                          <div style={{ fontSize: 11, color: "var(--md-on-surface-variant)" }}>{t.unsur}</div>
                        )}
                      </td>
                      {!isFinal && (
                        <td style={{ padding: 8, textAlign: "right" }}>
                          <button
                            type="button"
                            onClick={() => handleDelete(t._id)}
                            className="reksa-btn"
                            style={{
                              minHeight: 28,
                              padding: "0 8px",
                              fontSize: 11,
                              background: "var(--md-error-container)",
                              color: "var(--md-error)",
                            }}
                          >
                            Hapus
                          </button>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div
              style={{
                fontSize: 12.5,
                color: "var(--md-warning)",
                textAlign: "center",
                padding: 14,
                background: "var(--md-warning-container)",
                borderRadius: 10,
              }}
            >
              Belum ada anggota pada unsur ini. Tambahkan manual atau salin dari periode sebelumnya.
            </div>
          )}
        </>
      )}
    </div>
  );
}

function LampiranPenilaiSelector({
  sk,
  isFinal,
  onRefresh,
}: {
  sk: any;
  isFinal: boolean;
  onRefresh: () => void;
}) {
  const { toast } = useFeedback();
  const [pool, setPool] = useState<any[]>([]);
  const [checked, setChecked] = useState<Record<string, boolean>>({});
  const [roles, setRoles] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const loadPool = async () => {
    try {
      setLoading(true);
      const res = await fetch(`/api/admin/rpl-period-penilai?periodId=${sk.periodId}&includeMaster=1`);
      if (res.ok) {
        const json = await res.json();
        const items = json.pool || [];
        setPool(items);
        const nextChecked: Record<string, boolean> = {};
        const nextRoles: Record<string, string> = {};
        for (const p of items) {
          nextChecked[p.penilaiId] = Boolean(p.isSelectedInPeriod);
          nextRoles[p.penilaiId] = p.peranDalamTim || "Anggota";
        }
        setChecked(nextChecked);
        setRoles(nextRoles);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPool();
  }, [sk.periodId]);

  const handleSave = async () => {
    const selected = pool
      .filter((p) => checked[p.penilaiId])
      .map((p) => ({
        penilaiId: p.penilaiId,
        peranDalamTim: roles[p.penilaiId] || "Anggota",
        jenisPenilai: p.jenisPenilai,
      }));

    try {
      setSaving(true);
      const res = await fetch(`/api/admin/rpl-period-penilai`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ periodId: sk.periodId, selected }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message);
      toast.success(json.message);
      await loadPool();
      onRefresh();
    } catch (e: any) {
      toast.error(e.message || "Gagal menyimpan pilihan penilai periode.");
    } finally {
      setSaving(false);
    }
  };

  const selectedCount = pool.filter((p) => checked[p.penilaiId]).length;

  if (loading) {
    return <div style={{ fontSize: 12.5, color: "var(--md-on-surface-variant)" }}>Memuat daftar penilai...</div>;
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      <div style={{ fontSize: 12, color: "var(--md-on-surface-variant)", lineHeight: 1.5 }}>
        Centang penilai yang <strong>bertugas pada periode berjalan</strong>. Data dan pemetaan bidang ilmu penilai
        diatur di menu{" "}
        <Link href="/dashboard/admin/penilai/data-penilai" style={{ color: "var(--md-primary)", fontWeight: 700 }}>
          Data Penilai
        </Link>
        .
      </div>

      {pool.length === 0 ? (
        <div
          style={{
            padding: 14,
            borderRadius: 10,
            background: "var(--md-warning-container)",
            color: "var(--md-warning)",
            fontSize: 12.5,
          }}
        >
          Belum ada akun penilai aktif di sistem.
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {pool.map((p) => {
            const isChecked = Boolean(checked[p.penilaiId]);
            const missingKlaster = !p.klasters || p.klasters.length === 0;
            return (
              <div
                key={p.penilaiId}
                style={{
                  padding: "10px 12px",
                  borderRadius: 10,
                  border: isChecked ? "1.5px solid var(--md-primary)" : "1px solid var(--md-outline-variant)",
                  background: isChecked ? "var(--md-primary-container)" : "var(--md-surface-2)",
                  display: "flex",
                  flexDirection: "column",
                  gap: 8,
                }}
              >
                <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 8 }}>
                  <label
                    style={{
                      display: "flex",
                      alignItems: "flex-start",
                      gap: 8,
                      cursor: isFinal ? "default" : "pointer",
                      flex: 1,
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={isChecked}
                      disabled={isFinal}
                      onChange={(e) => setChecked((prev) => ({ ...prev, [p.penilaiId]: e.target.checked }))}
                      style={{ marginTop: 3 }}
                    />
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 700, color: "var(--md-on-surface)" }}>{p.name}</div>
                      <div style={{ fontSize: 11.5, color: "var(--md-on-surface-variant)" }}>
                        {p.nidn ? `NIDN: ${p.nidn} · ` : ""}
                        {p.jenisPenilai}
                      </div>
                    </div>
                  </label>

                  {isChecked && !isFinal && (
                    <select
                      value={roles[p.penilaiId] || "Anggota"}
                      onChange={(e) => setRoles((prev) => ({ ...prev, [p.penilaiId]: e.target.value }))}
                      className="reksa-input"
                      style={{ width: "auto", minHeight: 30, padding: "2px 8px", fontSize: 11.5 }}
                    >
                      <option value="Ketua">Ketua</option>
                      <option value="Sekretaris">Sekretaris</option>
                      <option value="Anggota">Anggota</option>
                    </select>
                  )}
                </div>

                <div style={{ fontSize: 11.5, paddingLeft: 22 }}>
                  {missingKlaster ? (
                    <span style={{ color: "var(--md-error)", fontWeight: 600 }}>
                      Belum dipetakan ke klaster bidang ilmu (atur di Data Penilai).
                    </span>
                  ) : (
                    <span style={{ color: "var(--md-on-surface-variant)" }}>
                      <strong>Klaster:</strong> {p.klasters.map((k: any) => k.namaKlaster).join(", ")}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {!isFinal && pool.length > 0 && (
        <button
          type="button"
          onClick={handleSave}
          disabled={saving}
          className="reksa-btn reksa-btn-primary"
          style={{ width: "100%" }}
        >
          {saving ? "Menyimpan..." : `Simpan Pilihan Penilai Periode (${selectedCount} Dipilih)`}
        </button>
      )}
    </div>
  );
}

function LampiranKlasterMatkul({ sk }: { sk: any }) {
  const [klasters, setKlasters] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`/api/admin/sk-generator/${sk._id}/preview-data`)
      .then((r) => r.json())
      .then((j) => setKlasters(j.data?.klastersWithMatkul || []))
      .finally(() => setLoading(false));
  }, [sk._id]);

  if (loading) {
    return <div style={{ fontSize: 12.5, color: "var(--md-on-surface-variant)" }}>Memuat daftar klaster...</div>;
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      <p style={{ fontSize: 12, color: "var(--md-on-surface-variant)", margin: 0 }}>
        Daftar ini diambil otomatis dari menu{" "}
        <Link href="/dashboard/akademik/klaster" style={{ color: "var(--md-primary)", fontWeight: 700 }}>
          Data Klaster
        </Link>{" "}
        ({klasters.length} klaster aktif).
      </p>
      <div style={{ display: "flex", flexDirection: "column", gap: 6, maxHeight: 280, overflowY: "auto" }}>
        {klasters.map((k, idx) => (
          <div
            key={k._id}
            style={{
              padding: "8px 10px",
              borderRadius: 8,
              border: "1px solid var(--md-outline-variant)",
              background: "var(--md-surface-2)",
              fontSize: 12,
              display: "flex",
              justifyContent: "space-between",
              gap: 8,
            }}
          >
            <span style={{ fontWeight: 600, color: "var(--md-on-surface)" }}>
              {idx + 1}. {k.namaKlaster}
            </span>
            <span style={{ color: "var(--md-on-surface-variant)", whiteSpace: "nowrap" }}>
              {k.courses.length} MK · {k.totalSks} SKS
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

function LampiranPenugasan({ sk }: { sk: any }) {
  const [grouped, setGrouped] = useState<any[]>([]);
  const [students, setStudents] = useState<Array<{ id: string; name: string }>>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`/api/admin/sk-generator/${sk._id}/preview-data`)
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => {
        const groups = j?.data?.groupedByPenilai || [];
        setGrouped(groups);
        const sMap = new Map<string, string>();
        for (const g of groups) {
          for (const item of g.items || []) {
            if (item.mahasiswaId) sMap.set(item.mahasiswaId, item.mahasiswaNama);
          }
        }
        setStudents([...sMap.entries()].map(([id, name]) => ({ id, name })));
      })
      .finally(() => setLoading(false));
  }, [sk._id]);

  if (loading) {
    return <div style={{ fontSize: 12.5, color: "var(--md-on-surface-variant)" }}>Memuat daftar penugasan...</div>;
  }

  if (grouped.length === 0) {
    return (
      <div style={{ fontSize: 12.5, color: "var(--md-on-surface-variant)", textAlign: "center", padding: 14 }}>
        Belum ada penugasan aktif (Plotting F03 kosong).
      </div>
    );
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      <div style={{ fontSize: 12, color: "var(--md-on-surface-variant)", lineHeight: 1.5 }}>
        Lampiran disusun kolektif per <strong>Tim Penilai</strong> ({grouped.length} penilai). Anda juga dapat mencetak
        potongan lampiran khusus per asesi di bawah.
      </div>

      {students.length > 0 && (
        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          {students.map((s) => (
            <div
              key={s.id}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 8,
                padding: "7px 10px",
                borderRadius: 8,
                background: "var(--md-surface-2)",
                border: "1px solid var(--md-outline-variant)",
                fontSize: 12,
              }}
            >
              <span style={{ fontWeight: 600, color: "var(--md-on-surface)" }}>{s.name}</span>
              <Link
                href={`/dashboard/admin/sk-generator/${sk._id}/preview?mahasiswaId=${s.id}`}
                target="_blank"
                style={{ fontSize: 11.5, fontWeight: 700, color: "var(--md-primary)", textDecoration: "none" }}
              >
                Cetak per Asesi ↗
              </Link>
            </div>
          ))}
        </div>
      )}

      <div style={{ display: "flex", flexDirection: "column", gap: 10, maxHeight: 300, overflowY: "auto" }}>
        {grouped.map((g) => (
          <div
            key={g.penilaiId}
            style={{
              border: "1px solid var(--md-outline-variant)",
              borderRadius: 10,
              overflow: "hidden",
            }}
          >
            <div
              style={{
                padding: "7px 10px",
                background: "var(--md-surface-2)",
                borderBottom: "1px solid var(--md-outline-variant)",
                fontSize: 12,
                fontWeight: 700,
                color: "var(--md-on-surface)",
                display: "flex",
                justifyContent: "space-between",
              }}
            >
              <span>{g.penilaiNama}</span>
              <span style={{ color: "var(--md-on-surface-variant)", fontWeight: 600 }}>{g.items.length} klaster</span>
            </div>
            <div style={{ padding: "6px 10px", display: "flex", flexDirection: "column", gap: 4 }}>
              {g.items.map((item: any) => (
                <div key={item._id} style={{ fontSize: 11.5, color: "var(--md-on-surface-variant)" }}>
                  <strong style={{ color: "var(--md-on-surface)" }}>{item.mahasiswaNama}</strong> · {item.klasterName}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
