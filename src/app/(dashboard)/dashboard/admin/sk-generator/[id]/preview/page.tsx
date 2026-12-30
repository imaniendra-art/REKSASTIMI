"use client";

import { useEffect, useState, use } from "react";
import { DocumentPreviewBar } from "@/components/document/DocumentPreviewBar";
import { RINCIAN_TUGAS_112_2025, SK_LABELS, TEAM_KATEGORI_LABELS, type SkType, type TeamKategori } from "@/lib/rpl-sk";

function formatDateIndo(dateValue?: string | Date | null) {
  const d = dateValue ? new Date(dateValue) : new Date();
  if (Number.isNaN(d.getTime())) return "-";
  return d.toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });
}

function KopSurat() {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 16,
        borderBottom: "3px solid #062B66",
        paddingBottom: 12,
        marginBottom: 4,
      }}
    >
      <img
        src="/logo_stimi.png"
        alt="Logo STIMI YAPMI Makassar"
        style={{ width: 68, height: 68, objectFit: "contain", flexShrink: 0 }}
      />
      <div style={{ flex: 1, textAlign: "center", paddingRight: 40 }}>
        <div style={{ fontSize: "9.5pt", fontWeight: 700, color: "#062B66", letterSpacing: "0.06em" }}>
          YAYASAN PENDIDIKAN MANAJEMEN INDONESIA (YAPMI)
        </div>
        <div style={{ fontSize: "13.5pt", fontWeight: 900, color: "#062B66", marginTop: 2, letterSpacing: "0.02em" }}>
          SEKOLAH TINGGI ILMU MANAJEMEN INDONESIA (STIMI) YAPMI MAKASSAR
        </div>
        <div style={{ fontSize: "8.5pt", color: "#334155", marginTop: 3 }}>
          Program Studi S1 Manajemen · Jl. Perintis Kemerdekaan Km. 9 No. 17 Makassar
        </div>
      </div>
    </div>
  );
}

function LampiranHeader({ sk }: { sk: any }) {
  return (
    <div
      style={{
        background: "linear-gradient(90deg, #EAF1FB 0%, #F5F7FB 100%)",
        borderLeft: "5px solid #062B66",
        borderBottom: "2px solid #C59B27",
        padding: "10px 14px",
        marginBottom: 16,
        fontSize: "9.5pt",
      }}
    >
      <div style={{ fontWeight: 800, color: "#062B66", marginBottom: 4 }}>
        LAMPIRAN KEPUTUSAN KETUA STIMI YAPMI MAKASSAR
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "90px 12px 1fr", rowGap: 2, color: "#1e293b" }}>
        <span>Nomor</span>
        <span>:</span>
        <b>{sk.skNumber}</b>
        <span>Tentang</span>
        <span>:</span>
        <b>{sk.title}</b>
      </div>
    </div>
  );
}

function SignBlock({ sk }: { sk: any }) {
  return (
    <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 34, pageBreakInside: "avoid" }}>
      <div style={{ width: 260, fontSize: "10pt", lineHeight: 1.5 }}>
        <div>Ditetapkan di: Makassar</div>
        <div>Pada tanggal: {formatDateIndo(sk.effectiveDate)}</div>
        <div style={{ marginTop: 4, fontWeight: 700 }}>{sk.signerTitle || "Ketua STIMI YAPMI Makassar"},</div>
        <div style={{ height: 64 }} />
        <div style={{ fontWeight: 800, textDecoration: "underline" }}>
          {sk.signerName || "(................................................)"}
        </div>
        {sk.signerNidn && <div style={{ fontSize: "9pt" }}>NIDN/NIP. {sk.signerNidn}</div>}
      </div>
    </div>
  );
}

function SectionBanner({ title }: { title: string }) {
  return (
    <div
      style={{
        background: "linear-gradient(90deg, #EAF1FB 0%, #F5F7FB 100%)",
        borderLeft: "4px solid #062B66",
        borderBottom: "1.5px solid #C59B27",
        padding: "6px 12px",
        fontSize: "10pt",
        fontWeight: 800,
        color: "#062B66",
        textTransform: "uppercase",
        marginTop: 18,
        marginBottom: 8,
        letterSpacing: "0.02em",
      }}
    >
      {title}
    </div>
  );
}

export default function PreviewSkPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [payload, setPayload] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const mahasiswaId = params.get("mahasiswaId");
    const qs = mahasiswaId ? `?mahasiswaId=${encodeURIComponent(mahasiswaId)}` : "";

    fetch(`/api/admin/sk-generator/${id}/preview-data${qs}`)
      .then(async (r) => {
        if (!r.ok) throw new Error("Gagal memuat pratinjau SK.");
        return r.json();
      })
      .then((json) => setPayload(json.data))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return <div style={{ padding: 48, textAlign: "center", fontFamily: "sans-serif" }}>Menyiapkan dokumen SK...</div>;
  }
  if (error || !payload?.sk) {
    return (
      <div style={{ padding: 48, textAlign: "center", color: "#b91c1c", fontFamily: "sans-serif" }}>
        {error || "Data SK tidak ditemukan."}
      </div>
    );
  }

  const {
    sk,
    period,
    lampiran,
    team,
    selectedPenilai,
    klastersWithMatkul,
    groupedByPenilai,
    filterMahasiswaName,
    finalResults,
  } = payload;
  const timRpl = (team || []).filter((t: any) => t.kategori !== "KOMITE_RPL");
  const komiteRpl = (team || []).filter((t: any) => t.kategori === "KOMITE_RPL");
  const topRoles = timRpl.filter((t: any) =>
    ["PENGARAH", "KOORDINATOR_RPL", "SEKRETARIS"].includes(t.kategori)
  );
  const anggotaTimRpl = timRpl.filter(
    (t: any) => !["PENGARAH", "KOORDINATOR_RPL", "SEKRETARIS"].includes(t.kategori)
  );

  return (
    <div style={{ background: "#E2E8F0", minHeight: "100vh", paddingBottom: 40 }}>
      <style
        dangerouslySetInnerHTML={{
          __html: `
            @page { size: A4 portrait; margin: 16mm 16mm 18mm 16mm; }
            .sk-sheet {
              background: #fff;
              width: 210mm;
              min-height: 297mm;
              margin: 20px auto;
              padding: 18mm 18mm 20mm 18mm;
              box-sizing: border-box;
              box-shadow: 0 10px 30px rgba(6, 43, 102, 0.14);
              position: relative;
              font-family: "Times New Roman", Times, Georgia, serif;
              color: #0f172a;
              line-height: 1.45;
              font-size: 10.5pt;
            }
            .sk-watermark {
              position: absolute;
              top: 48%;
              left: 50%;
              transform: translate(-50%, -50%) rotate(-38deg);
              font-size: 56px;
              font-weight: 900;
              color: rgba(6, 43, 102, 0.06);
              white-space: nowrap;
              pointer-events: none;
              z-index: 0;
              font-family: sans-serif;
            }
            .sk-row {
              display: grid;
              grid-template-columns: 112px 14px 1fr;
              margin-bottom: 10px;
              text-align: justify;
            }
            .sk-table {
              width: 100%;
              border-collapse: collapse;
              margin-top: 8px;
              margin-bottom: 12px;
              font-family: Arial, Helvetica, sans-serif;
              font-size: 8.8pt;
            }
            .sk-table th {
              background: #062B66 !important;
              color: #fff !important;
              border: 1px solid #062B66;
              padding: 6px 8px;
              text-align: left;
              font-weight: 700;
              -webkit-print-color-adjust: exact;
              print-color-adjust: exact;
            }
            .sk-table td {
              border: 1px solid #cbd5e1;
              padding: 6px 8px;
              vertical-align: top;
            }
            .sk-table tr:nth-child(even) td { background: #F8FAFC; }
            .sk-page-break { page-break-before: always; break-before: page; }
            @media print {
              body { background: #fff !important; }
              .sk-sheet {
                width: 100% !important;
                min-height: auto !important;
                margin: 0 !important;
                padding: 0 !important;
                box-shadow: none !important;
              }
              .no-print { display: none !important; }
            }
          `,
        }}
      />

      <DocumentPreviewBar
        title={SK_LABELS[sk.skType as SkType] || sk.skType}
        code={sk.status}
        studentName={period?.namaPeriode || "Periode RPL"}
        backHref={`/dashboard/admin/sk-generator/${sk._id}`}
      />

      {/* HALAMAN 1: SURAT KEPUTUSAN UTAMA */}
      <div className="sk-sheet">
        {sk.status !== "FINAL" && <div className="sk-watermark">DRAFT</div>}
        <div style={{ position: "relative", zIndex: 1 }}>
          <KopSurat />
          <div style={{ borderBottom: "1px solid #C59B27", marginBottom: 20 }} />

          <div style={{ textAlign: "center", marginBottom: 22 }}>
            <div style={{ fontSize: "12pt", fontWeight: 800, color: "#062B66" }}>
              KEPUTUSAN KETUA STIMI YAPMI MAKASSAR
            </div>
            <div style={{ fontSize: "10.5pt", fontWeight: 700, marginTop: 2 }}>
              NOMOR: {sk.skNumber === "-" ? ".................................." : sk.skNumber}
            </div>
            <div style={{ fontSize: "10.5pt", fontWeight: 700, marginTop: 14 }}>TENTANG</div>
            <div style={{ fontSize: "11pt", fontWeight: 800, textTransform: "uppercase", marginTop: 4 }}>
              {sk.title}
            </div>
            {period?.namaPeriode && (
              <div style={{ fontSize: "9.5pt", color: "#475569", marginTop: 3 }}>
                Periode Akademik: {period.namaPeriode}
              </div>
            )}
          </div>

          <div className="sk-row">
            <b>Menimbang</b>
            <b>:</b>
            <ol style={{ margin: 0, paddingLeft: 18 }}>
              {(sk.konsideranMenimbang || []).map((item: string, idx: number) => (
                <li key={idx} style={{ marginBottom: 4 }}>
                  {item}
                </li>
              ))}
            </ol>
          </div>

          <div className="sk-row" style={{ marginTop: 12 }}>
            <b>Mengingat</b>
            <b>:</b>
            <ol style={{ margin: 0, paddingLeft: 18 }}>
              {(sk.dasarHukum || []).map((item: string, idx: number) => (
                <li key={idx} style={{ marginBottom: 4 }}>
                  {item}
                </li>
              ))}
            </ol>
          </div>

          <div style={{ textAlign: "center", fontWeight: 800, letterSpacing: "0.08em", margin: "18px 0 12px" }}>
            MEMUTUSKAN
          </div>

          <div className="sk-row">
            <b>Menetapkan</b>
            <b>:</b>
            <div>
              <div style={{ fontWeight: 800, textTransform: "uppercase", marginBottom: 8 }}>{sk.title}</div>
              {(sk.diktumMenetapkan || []).map((item: string, idx: number) => {
                const colonIdx = item.indexOf(":");
                const hasPrefix =
                  colonIdx > 0 && /^(KESATU|KEDUA|KETIGA|KEEMPAT|KELIMA)$/i.test(item.slice(0, colonIdx).trim());
                return (
                  <div key={idx} style={{ display: "flex", gap: 8, marginBottom: 6 }}>
                    {hasPrefix ? (
                      <>
                        <b style={{ minWidth: 74 }}>{item.slice(0, colonIdx + 1)}</b>
                        <span style={{ flex: 1 }}>{item.slice(colonIdx + 1).trim()}</span>
                      </>
                    ) : (
                      <span>{item}</span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <SignBlock sk={sk} />
        </div>
      </div>

      {/* LAMPIRAN: SK_PENGELOLA_RPL (3 PILAR SESUAI 112/B/KPT/2025) */}
      {sk.skType === "SK_PENGELOLA_RPL" && (
        <div className="sk-sheet sk-page-break">
          {sk.status !== "FINAL" && <div className="sk-watermark">DRAFT</div>}
          <div style={{ position: "relative", zIndex: 1 }}>
            <LampiranHeader sk={sk} />
            <div style={{ textAlign: "center", fontWeight: 800, fontSize: "11pt", color: "#062B66", marginBottom: 14 }}>
              SUSUNAN PERSONALIA &amp; RINCIAN TUGAS PENGELOLA RPL
            </div>

            {topRoles.length > 0 && (
              <div style={{ marginBottom: 10, fontSize: "9.8pt" }}>
                {topRoles.map((r: any) => (
                  <div key={r._id} style={{ display: "grid", gridTemplateColumns: "145px 12px 1fr", marginBottom: 3 }}>
                    <b>{TEAM_KATEGORI_LABELS[r.kategori as TeamKategori] || r.kategori}</b>
                    <span>:</span>
                    <span>
                      <b>{r.nama}</b>
                      {r.unsur ? ` (${r.unsur})` : ""}
                    </span>
                  </div>
                ))}
              </div>
            )}

            <SectionBanner title="I. Tim RPL (Unit Fasilitator dan Administrasi)" />
            <table className="sk-table">
              <thead>
                <tr>
                  <th style={{ width: 32, textAlign: "center" }}>No</th>
                  <th>Nama Lengkap / NIDN / NIP</th>
                  <th>Jabatan dalam Tim</th>
                  <th>Jabatan Struktural / Unsur</th>
                </tr>
              </thead>
              <tbody>
                {anggotaTimRpl.length === 0 && topRoles.length === 0 ? (
                  <tr>
                    <td colSpan={4} style={{ textAlign: "center", color: "#64748b" }}>
                      Belum ada anggota Tim RPL.
                    </td>
                  </tr>
                ) : (
                  (anggotaTimRpl.length > 0 ? anggotaTimRpl : topRoles).map((t: any, idx: number) => (
                    <tr key={t._id}>
                      <td style={{ textAlign: "center" }}>{idx + 1}</td>
                      <td>
                        <b>{t.nama}</b>
                        {t.nidnNip ? <div style={{ fontSize: "8pt", color: "#475569" }}>{t.nidnNip}</div> : null}
                      </td>
                      <td>{t.jabatanDalamTim}</td>
                      <td>{t.unsur || "-"}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
            <ol style={{ fontSize: "8.8pt", margin: "4px 0 10px", paddingLeft: 18 }}>
              {RINCIAN_TUGAS_112_2025.TIM_RPL.map((d, i) => (
                <li key={i} style={{ marginBottom: 2 }}>
                  {d}
                </li>
              ))}
            </ol>

            <SectionBanner title="II. Tim Penilai / Asesor RPL" />
            <table className="sk-table">
              <thead>
                <tr>
                  <th style={{ width: 32, textAlign: "center" }}>No</th>
                  <th>Nama Lengkap / NIDN</th>
                  <th style={{ width: 90 }}>Peran</th>
                  <th>Jenis / Bidang Keahlian</th>
                  <th>Klaster Pengampuan</th>
                </tr>
              </thead>
              <tbody>
                {(selectedPenilai || []).length === 0 ? (
                  <tr>
                    <td colSpan={5} style={{ textAlign: "center", color: "#64748b" }}>
                      Belum ada penilai yang dipilih untuk periode ini.
                    </td>
                  </tr>
                ) : (
                  selectedPenilai.map((p: any, idx: number) => (
                    <tr key={p.penilaiId}>
                      <td style={{ textAlign: "center" }}>{idx + 1}</td>
                      <td>
                        <b>{p.name}</b>
                        {p.nidn ? <div style={{ fontSize: "8pt", color: "#475569" }}>NIDN: {p.nidn}</div> : null}
                      </td>
                      <td>{p.peranDalamTim || "Anggota"}</td>
                      <td>
                        {p.jenisPenilai}
                        {p.bidangKeahlian ? ` · ${p.bidangKeahlian}` : ""}
                      </td>
                      <td>
                        {p.klasters?.length > 0
                          ? p.klasters.map((k: any) => k.namaKlaster).join(", ")
                          : "-"}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
            <ol style={{ fontSize: "8.8pt", margin: "4px 0 10px", paddingLeft: 18 }}>
              {RINCIAN_TUGAS_112_2025.TIM_PENILAI.map((d, i) => (
                <li key={i} style={{ marginBottom: 2 }}>
                  {d}
                </li>
              ))}
            </ol>

            <SectionBanner title="III. Komite RPL (Penjaminan Mutu)" />
            <table className="sk-table">
              <thead>
                <tr>
                  <th style={{ width: 32, textAlign: "center" }}>No</th>
                  <th>Nama Lengkap / NIDN / NIP</th>
                  <th>Jabatan dalam Komite</th>
                  <th>Jabatan Struktural / Unsur</th>
                </tr>
              </thead>
              <tbody>
                {komiteRpl.length === 0 ? (
                  <tr>
                    <td colSpan={4} style={{ textAlign: "center", color: "#64748b" }}>
                      Belum ada anggota Komite RPL.
                    </td>
                  </tr>
                ) : (
                  komiteRpl.map((t: any, idx: number) => (
                    <tr key={t._id}>
                      <td style={{ textAlign: "center" }}>{idx + 1}</td>
                      <td>
                        <b>{t.nama}</b>
                        {t.nidnNip ? <div style={{ fontSize: "8pt", color: "#475569" }}>{t.nidnNip}</div> : null}
                      </td>
                      <td>{t.jabatanDalamTim}</td>
                      <td>{t.unsur || "-"}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
            <ol style={{ fontSize: "8.8pt", margin: "4px 0 10px", paddingLeft: 18 }}>
              {RINCIAN_TUGAS_112_2025.KOMITE_RPL.map((d, i) => (
                <li key={i} style={{ marginBottom: 2 }}>
                  {d}
                </li>
              ))}
            </ol>

            <SignBlock sk={sk} />
          </div>
        </div>
      )}

      {/* LAMPIRAN: SK_PENETAPAN_KLASTER_MATKUL */}
      {sk.skType === "SK_PENETAPAN_KLASTER_MATKUL" && (
        <div className="sk-sheet sk-page-break">
          {sk.status !== "FINAL" && <div className="sk-watermark">DRAFT</div>}
          <div style={{ position: "relative", zIndex: 1 }}>
            <LampiranHeader sk={sk} />
            <div style={{ textAlign: "center", fontWeight: 800, fontSize: "11pt", color: "#062B66", marginBottom: 14 }}>
              DAFTAR KLASTER &amp; MATA KULIAH JALUR RPL TIPE A
            </div>
            {(klastersWithMatkul || []).map((k: any, kIdx: number) => (
              <div key={k._id} style={{ pageBreakInside: "avoid", marginBottom: 14 }}>
                <SectionBanner title={`${kIdx + 1}. ${k.namaKlaster} (${k.courses.length} MK · ${k.totalSks} SKS)`} />
                <table className="sk-table">
                  <thead>
                    <tr>
                      <th style={{ width: 32, textAlign: "center" }}>No</th>
                      <th style={{ width: 90 }}>Kode MK</th>
                      <th>Nama Mata Kuliah</th>
                      <th style={{ width: 55, textAlign: "center" }}>SKS</th>
                      <th style={{ width: 70, textAlign: "center" }}>Semester</th>
                    </tr>
                  </thead>
                  <tbody>
                    {k.courses.map((c: any, cIdx: number) => (
                      <tr key={c._id}>
                        <td style={{ textAlign: "center" }}>{cIdx + 1}</td>
                        <td style={{ fontFamily: "monospace" }}>{c.kode}</td>
                        <td>{c.nama}</td>
                        <td style={{ textAlign: "center" }}>{c.sks}</td>
                        <td style={{ textAlign: "center" }}>{c.semester || "-"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ))}
            <SignBlock sk={sk} />
          </div>
        </div>
      )}

      {/* LAMPIRAN: SK_KEAHLIAN_PENILAI & LEGACY SK_PENILAI_RPL */}
      {(sk.skType === "SK_KEAHLIAN_PENILAI" || sk.skType === "SK_PENILAI_RPL") && (
        <div className="sk-sheet sk-page-break">
          {sk.status !== "FINAL" && <div className="sk-watermark">DRAFT</div>}
          <div style={{ position: "relative", zIndex: 1 }}>
            <LampiranHeader sk={sk} />
            <div style={{ textAlign: "center", fontWeight: 800, fontSize: "11pt", color: "#062B66", marginBottom: 14 }}>
              PEMETAAN BIDANG KEAHLIAN &amp; KLASTER TIM PENILAI RPL
            </div>
            <table className="sk-table">
              <thead>
                <tr>
                  <th style={{ width: 32, textAlign: "center" }}>No</th>
                  <th>Nama Penilai / NIDN</th>
                  <th style={{ width: 95 }}>Jenis</th>
                  <th style={{ width: 90 }}>Peran</th>
                  <th>Klaster Bidang Ilmu yang Diampu</th>
                </tr>
              </thead>
              <tbody>
                {(selectedPenilai || []).length === 0 ? (
                  <tr>
                    <td colSpan={5} style={{ textAlign: "center", color: "#64748b" }}>
                      Belum ada penilai aktif periode ini.
                    </td>
                  </tr>
                ) : (
                  selectedPenilai.map((p: any, idx: number) => (
                    <tr key={p.penilaiId}>
                      <td style={{ textAlign: "center" }}>{idx + 1}</td>
                      <td>
                        <b>{p.name}</b>
                        {p.nidn ? <div style={{ fontSize: "8pt", color: "#475569" }}>NIDN: {p.nidn}</div> : null}
                        {p.bidangKeahlian ? (
                          <div style={{ fontSize: "8pt", color: "#475569" }}>{p.bidangKeahlian}</div>
                        ) : null}
                      </td>
                      <td>{p.jenisPenilai}</td>
                      <td>{p.peranDalamTim || "Anggota"}</td>
                      <td>
                        {p.klasters?.length > 0 ? (
                          <ol style={{ margin: 0, paddingLeft: 16 }}>
                            {p.klasters.map((k: any) => (
                              <li key={k._id}>{k.namaKlaster}</li>
                            ))}
                          </ol>
                        ) : (
                          "-"
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
            <SignBlock sk={sk} />
          </div>
        </div>
      )}

      {/* LAMPIRAN: PEDOMAN */}
      {(sk.skType === "SK_PEDOMAN_INSTITUSI" || sk.skType === "SK_PEDOMAN_PRODI") && (lampiran || []).length > 0 && (
        <div className="sk-sheet sk-page-break">
          <LampiranHeader sk={sk} />
          <SectionBanner title="Daftar Dokumen Pedoman Terlampir" />
          <ol style={{ fontSize: "10pt", paddingLeft: 20 }}>
            {lampiran.map((l: any, idx: number) => (
              <li key={idx} style={{ marginBottom: 10 }}>
                <b>{l.title}</b>
                <div style={{ fontSize: "9pt", color: "#062B66", wordBreak: "break-all" }}>{l.fileUrl}</div>
              </li>
            ))}
          </ol>
          <SignBlock sk={sk} />
        </div>
      )}

      {/* LAMPIRAN: SK_PENUGASAN_PENILAI (GROUPED PER PENILAI + FILTER ASESI) */}
      {sk.skType === "SK_PENUGASAN_PENILAI" && (
        <div className="sk-sheet sk-page-break">
          {sk.status !== "FINAL" && <div className="sk-watermark">DRAFT</div>}
          <div style={{ position: "relative", zIndex: 1 }}>
            <LampiranHeader sk={sk} />
            <div style={{ textAlign: "center", fontWeight: 800, fontSize: "11pt", color: "#062B66", marginBottom: 12 }}>
              DAFTAR PENUGASAN TIM PENILAI RPL TERHADAP ASESI
              {filterMahasiswaName && (
                <div style={{ fontSize: "9.5pt", fontWeight: 600, color: "#475569", marginTop: 3 }}>
                  Lampiran Khusus Asesi: {filterMahasiswaName}
                </div>
              )}
            </div>

            {(groupedByPenilai || []).length === 0 ? (
              <div style={{ textAlign: "center", color: "#64748b", padding: 24, fontSize: "10pt" }}>
                Belum ada penugasan penilai aktif pada periode ini.
              </div>
            ) : (
              (groupedByPenilai || []).map((g: any, gIdx: number) => (
                <div key={g.penilaiId} style={{ pageBreakInside: "avoid", marginBottom: 16 }}>
                  <SectionBanner
                    title={`${gIdx + 1}. ${g.penilaiNama}${g.penilaiNidn ? ` (NIDN: ${g.penilaiNidn})` : ""}${g.jenisPenilai ? ` · ${g.jenisPenilai}` : ""}`}
                  />
                  <table className="sk-table">
                    <thead>
                      <tr>
                        <th style={{ width: 32, textAlign: "center" }}>No</th>
                        <th>Nama Asesi (Mahasiswa)</th>
                        <th style={{ width: 135 }}>No. Registrasi / NIM</th>
                        <th>Klaster yang Dinilai</th>
                        <th style={{ width: 75, textAlign: "center" }}>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(g.items || []).map((p: any, idx: number) => (
                        <tr key={p._id}>
                          <td style={{ textAlign: "center" }}>{idx + 1}</td>
                          <td>
                            <b>{p.mahasiswaNama}</b>
                          </td>
                          <td style={{ fontFamily: "monospace", fontSize: "8.2pt" }}>
                            {p.registrationNumber || p.username}
                          </td>
                          <td>{p.klasterName}</td>
                          <td style={{ textAlign: "center" }}>{p.status}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ))
            )}
            <SignBlock sk={sk} />
          </div>
        </div>
      )}

      {/* LAMPIRAN: BA_PLENO */}
      {sk.skType === "BA_PLENO" && (
        <div className="sk-sheet sk-page-break">
          {sk.status !== "FINAL" && <div className="sk-watermark">DRAFT</div>}
          <div style={{ position: "relative", zIndex: 1 }}>
            <LampiranHeader sk={sk} />
            <table className="sk-table">
              <thead>
                <tr>
                  <th style={{ width: 32, textAlign: "center" }}>No</th>
                  <th>Nama Mahasiswa</th>
                  <th>Username / NIM</th>
                  <th style={{ textAlign: "center" }}>SKS Transfer</th>
                  <th style={{ textAlign: "center" }}>SKS Perolehan</th>
                  <th style={{ textAlign: "center" }}>Total SKS</th>
                </tr>
              </thead>
              <tbody>
                {(finalResults || []).map((r: any, idx: number) => (
                  <tr key={idx}>
                    <td style={{ textAlign: "center" }}>{idx + 1}</td>
                    <td>
                      <b>{r.mahasiswa?.name}</b>
                    </td>
                    <td>{r.mahasiswa?.username}</td>
                    <td style={{ textAlign: "center" }}>{r.totalSksTransfer}</td>
                    <td style={{ textAlign: "center" }}>{r.totalSksPerolehan}</td>
                    <td style={{ textAlign: "center", fontWeight: 700 }}>{r.totalSksDiakui}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <SignBlock sk={sk} />
          </div>
        </div>
      )}

      {/* LAMPIRAN: SK_HASIL_RPL */}
      {sk.skType === "SK_HASIL_RPL" && (
        <div className="sk-sheet sk-page-break">
          {sk.status !== "FINAL" && <div className="sk-watermark">DRAFT</div>}
          <div style={{ position: "relative", zIndex: 1 }}>
            <LampiranHeader sk={sk} />
            {(finalResults || []).map((r: any, idx: number) => (
              <div key={idx} style={{ marginBottom: 20, pageBreakInside: "avoid" }}>
                <SectionBanner
                  title={`${idx + 1}. ${r.mahasiswa?.name} (${r.mahasiswa?.username}) — Total ${r.totalSksDiakui} SKS`}
                />
                <table className="sk-table">
                  <thead>
                    <tr>
                      <th style={{ width: 32, textAlign: "center" }}>No</th>
                      <th>Mata Kuliah</th>
                      <th style={{ width: 55, textAlign: "center" }}>SKS</th>
                      <th style={{ width: 70, textAlign: "center" }}>Nilai</th>
                      <th style={{ width: 120 }}>Jenis Rekognisi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(r.recognizedCourses || []).map((c: any, cidx: number) => (
                      <tr key={cidx}>
                        <td style={{ textAlign: "center" }}>{cidx + 1}</td>
                        <td>{c.nama}</td>
                        <td style={{ textAlign: "center" }}>{c.sks}</td>
                        <td style={{ textAlign: "center", fontWeight: 700 }}>{c.nilaiHuruf}</td>
                        <td>{c.jenisRekognisi}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ))}
            <SignBlock sk={sk} />
          </div>
        </div>
      )}
    </div>
  );
}
