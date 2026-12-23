"use client";

import { useEffect, useState, use } from "react";
import Link from "next/link";

type VerifyCertData = {
  statusValiditas: string;
  message: string;
  certificateNumber: string;
  klasterName: string;
  mahasiswaName: string;
  mahasiswaIdentifier: string;
  issuedAt: string;
  jumlahMatkul: number;
};

export default function VerifySertifikatPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = use(params);
  const [data, setData] = useState<VerifyCertData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const verify = async () => {
      try {
        const res = await fetch(`/api/public/verify/sertifikat/${encodeURIComponent(token)}`);
        const json = await res.json();
        if (res.ok && json.success) {
          setData(json.data);
        } else {
          setError(json.message || "Sertifikat tidak ditemukan.");
        }
      } catch (err: any) {
        setError(err.message || "Gagal memverifikasi sertifikat.");
      } finally {
        setLoading(false);
      }
    };
    void verify();
  }, [token]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f5f7fb]">
        <div className="text-center">
          <div className="w-14 h-14 border-4 border-[#0066cc] border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-[#3b5578] font-medium">Memverifikasi keaslian sertifikat...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f5f7fb] py-12 px-4 sm:px-6 lg:px-8 font-sans">
      <div className="max-w-xl mx-auto">
        <div className="text-center mb-8">
          <h2 className="text-2xl font-bold text-[#062b66]">PT. Sinergi Manajemen &amp; Teknologi Digital</h2>
          <p className="text-[#3b5578] text-sm mt-1">Verifikasi Resmi Sertifikat Uji Kompetensi · Mitra REKSA STIMI YAPMI Makassar</p>
        </div>

        {error ? (
          <div className="bg-white p-8 rounded-2xl shadow-sm border border-[#dce7f7] text-center">
            <div className="text-5xl mb-4">❌</div>
            <h3 className="text-xl font-bold text-[#0b1f3a] mb-2">Verifikasi Gagal</h3>
            <p className="text-[#3b5578] mb-6 text-sm">{error}</p>
            <Link href="/" className="inline-block bg-[#eaf1fb] hover:bg-[#dce7f7] text-[#062b66] font-semibold py-2.5 px-6 rounded-lg text-sm">
              Kembali ke Beranda
            </Link>
          </div>
        ) : data ? (
          <div className="bg-white rounded-2xl shadow-sm border border-[#dce7f7] overflow-hidden">
            <div className="p-6 text-center bg-emerald-50 border-b border-emerald-100">
              <div className="text-5xl mb-3">✅</div>
              <h3 className="text-xl font-bold text-emerald-800">{data.statusValiditas}</h3>
              <p className="text-emerald-700 text-sm mt-1">{data.message}</p>
            </div>

            <div className="p-6 md:p-8">
              <dl className="space-y-4 text-sm">
                <div>
                  <dt className="text-[#3b5578] font-medium">Nomor Sertifikat</dt>
                  <dd className="mt-1 text-[#0b1f3a] font-mono font-bold">{data.certificateNumber}</dd>
                </div>
                <div>
                  <dt className="text-[#3b5578] font-medium">Nama Peserta</dt>
                  <dd className="mt-1 text-[#0b1f3a] font-bold text-base">{data.mahasiswaName}</dd>
                  <dd className="text-[#3b5578] text-xs">{data.mahasiswaIdentifier}</dd>
                </div>
                <div>
                  <dt className="text-[#3b5578] font-medium">Klaster Kompetensi</dt>
                  <dd className="mt-1 text-[#0b1f3a] font-semibold">{data.klasterName}</dd>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <dt className="text-[#3b5578] font-medium">Jumlah Mata Kuliah</dt>
                    <dd className="mt-1 text-[#0b1f3a] font-semibold">{data.jumlahMatkul} Mata Kuliah</dd>
                  </div>
                  <div>
                    <dt className="text-[#3b5578] font-medium">Tanggal Terbit</dt>
                    <dd className="mt-1 text-[#0b1f3a] font-semibold">
                      {new Date(data.issuedAt).toLocaleDateString("id-ID", {
                        day: "numeric",
                        month: "long",
                        year: "numeric",
                      })}
                    </dd>
                  </div>
                </div>
              </dl>
            </div>

            <div className="bg-[#f5f7fb] p-5 text-center border-t border-[#dce7f7]">
              <p className="text-xs text-[#3b5578] mb-3">
                Dikeluarkan secara resmi oleh sistem REKSA STIMI YAPMI Makassar. Rincian nilai disimpan privat pada akun peserta.
              </p>
              <Link href="/" className="text-[#0066cc] hover:underline font-semibold text-sm">
                Kunjungi Portal REKSA &rarr;
              </Link>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
