import { isValidObjectId } from "mongoose";
import { notFound, redirect } from "next/navigation";
import { DocumentPreviewBar } from "@/components/document/DocumentPreviewBar";
import { terbilangRupiah } from "@/app/(dashboard)/dashboard/keuangan/kuitansi/utils";
import { getFinanceSettings } from "@/lib/finance-settings";
import { connectMongoDB } from "@/lib/mongodb";
import { getSession } from "@/lib/session";
import { ApplicantProfile } from "@/models/ApplicantProfile";
import { Payment } from "@/models/Payment";
import { User } from "@/models/User";

type PageProps = {
  params: Promise<{ paymentId: string }>;
};

export async function generateMetadata({ params }: PageProps) {
  const { paymentId } = await params;
  return {
    title: `Kwitansi Pembayaran - ${paymentId.slice(-6).toUpperCase()}`
  };
}

function formatTanggalIndo(dateValue: Date | string) {
  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) return "-";
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric"
  }).format(date);
}

export default async function CetakKwitansiPage({ params }: PageProps) {
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }

  if (session.role === "admin") {
    redirect("/dashboard/keuangan-auth");
  }

  if (!["mahasiswa", "keuangan"].includes(session.role)) {
    redirect("/dashboard");
  }

  const { paymentId } = await params;
  if (!isValidObjectId(paymentId)) {
    notFound();
  }

  await connectMongoDB();

  const paymentFilter: Record<string, unknown> = {
    _id: paymentId,
    statusVerifikasi: "Diterima"
  };

  if (session.role === "mahasiswa") {
    paymentFilter.userId = session.id;
  }

  const [payment, finance] = await Promise.all([
    Payment.findOne(paymentFilter).lean(),
    getFinanceSettings()
  ]);

  if (!payment) {
    notFound();
  }

  const [user, profile] = await Promise.all([
    User.findById(payment.userId).select("name username").lean(),
    ApplicantProfile.findOne({ userId: payment.userId }).select("identity registrationNumber nim").lean()
  ]);

  const studentName = (profile?.identity?.fullName || user?.name || session.name || "MAHASISWA RPL").toUpperCase();
  const registrationNumber = profile?.registrationNumber || profile?.nim || user?.username || "-";
  const nominal = Number(payment.nominal || 0);
  const tanggalIndo = formatTanggalIndo(payment.tanggalBayar);
  const yearShort = new Date(payment.tanggalBayar).getFullYear().toString().slice(-2);
  const receiptNumber = `KWT-${yearShort}-${String(payment._id).slice(-6).toUpperCase()}`;
  const backHref = session.role === "mahasiswa" ? "/dashboard/mahasiswa/download" : "/dashboard/keuangan/kuitansi";

  return (
    <>
      <style>{printCss}</style>
      <DocumentPreviewBar
        code="KWT"
        title="Kwitansi Pembayaran Resmi"
        studentName={studentName}
        registrationNumber={registrationNumber}
        backHref={backHref}
      />

      <main className="kwitansi-stage">
        <article className="kwitansi-paper">
          <div className="kwitansi-watermark" aria-hidden="true">
            LUNAS
          </div>

          <header className="kwitansi-header">
            <div className="kwitansi-brand">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/logo_stimi.png" alt="Logo STIMI YAPMI" className="kwitansi-logo" />
              <div>
                <h1>KWITANSI PEMBAYARAN RESMI</h1>
                <p className="kwitansi-number">No. {receiptNumber}</p>
              </div>
            </div>
            <div className="kwitansi-org">
              <strong>{finance.institutionName}</strong>
              <span>Sistem Informasi REKSA RPL</span>
            </div>
          </header>

          <section className="kwitansi-body">
            <div className="kwitansi-row">
              <div className="kwitansi-label">Telah Terima Dari</div>
              <div className="kwitansi-value kwitansi-strong">{studentName}</div>
            </div>

            <div className="kwitansi-row">
              <div className="kwitansi-label">No. Registrasi / ID</div>
              <div className="kwitansi-value kwitansi-mono">{registrationNumber}</div>
            </div>

            <div className="kwitansi-row">
              <div className="kwitansi-label">Uang Sejumlah</div>
              <div className="kwitansi-terbilang"># {terbilangRupiah(nominal)} #</div>
            </div>

            <div className="kwitansi-row">
              <div className="kwitansi-label">Untuk Pembayaran</div>
              <div className="kwitansi-value">
                <strong>{payment.jenisPembayaran}</strong>
                {payment.keterangan && payment.keterangan !== "-" ? (
                  <span className="kwitansi-note"> — {payment.keterangan}</span>
                ) : null}
              </div>
            </div>
          </section>

          <div className="kwitansi-divider" />

          <footer className="kwitansi-footer">
            <div>
              <div className="kwitansi-amount-label">Nominal Terverifikasi</div>
              <div className="kwitansi-amount">Rp {nominal.toLocaleString("id-ID")}</div>
              <div className="kwitansi-stamp">
                <span>{finance.institutionName}</span>
                <strong>TERVERIFIKASI LUNAS</strong>
                <small>{tanggalIndo}</small>
              </div>
            </div>

            <div className="kwitansi-signature">
              <p>Makassar, {tanggalIndo}</p>
              <div className="kwitansi-sign-space" />
              <div className="kwitansi-signer">{finance.treasurerName}</div>
              <div className="kwitansi-signer-org">{finance.institutionName}</div>
            </div>
          </footer>

          <p className="kwitansi-disclaimer">
            * Kwitansi ini sah dan diterbitkan secara otomatis oleh sistem REKSA {finance.institutionName} setelah pembayaran diverifikasi oleh Bagian Keuangan.
          </p>
        </article>
      </main>
    </>
  );
}

const printCss = `
  @page {
    size: A5 landscape;
    margin: 12mm;
  }

  html, body {
    margin: 0;
    padding: 0;
    background: #0369a1;
    font-family: Inter, system-ui, -apple-system, sans-serif;
    color: #0f172a;
  }

  .kwitansi-stage {
    min-height: 100vh;
    padding: 88px 20px 40px;
    display: flex;
    align-items: center;
    justify-content: center;
    box-sizing: border-box;
  }

  .kwitansi-paper {
    width: 100%;
    max-width: 210mm;
    background: #ffffff;
    border-radius: 12px;
    padding: 28px 34px;
    box-sizing: border-box;
    position: relative;
    overflow: hidden;
  }

  .kwitansi-watermark {
    position: absolute;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%) rotate(-22deg);
    font-size: 72pt;
    font-weight: 900;
    letter-spacing: 8px;
    color: rgba(5, 150, 105, 0.06);
    border: 10px solid rgba(5, 150, 105, 0.06);
    padding: 10px 32px;
    pointer-events: none;
    user-select: none;
  }

  .kwitansi-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 16px;
    background: #e0f2fe;
    border-left: 6px solid #0369a1;
    border-radius: 6px 10px 10px 6px;
    padding: 14px 20px;
    margin-bottom: 22px;
    position: relative;
    z-index: 1;
  }

  .kwitansi-brand {
    display: flex;
    align-items: center;
    gap: 14px;
  }

  .kwitansi-logo {
    width: 52px;
    height: 52px;
    object-fit: contain;
  }

  .kwitansi-header h1 {
    margin: 0;
    font-size: 16px;
    font-weight: 900;
    letter-spacing: 0.06em;
    color: #0369a1;
  }

  .kwitansi-number {
    margin: 2px 0 0;
    font-size: 12px;
    font-family: ui-monospace, SFMono-Regular, monospace;
    font-weight: 700;
    color: #0c4a6e;
  }

  .kwitansi-org {
    text-align: right;
    font-size: 12px;
    color: #0c4a6e;
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  .kwitansi-body {
    display: flex;
    flex-direction: column;
    gap: 12px;
    position: relative;
    z-index: 1;
  }

  .kwitansi-row {
    display: grid;
    grid-template-columns: 170px 1fr;
    gap: 12px;
    align-items: baseline;
  }

  .kwitansi-label {
    font-size: 12.5px;
    font-weight: 600;
    color: #475569;
  }

  .kwitansi-value {
    font-size: 13.5px;
    color: #0f172a;
    border-bottom: 1px solid #e2e8f0;
    padding-bottom: 4px;
  }

  .kwitansi-strong {
    font-size: 15px;
    font-weight: 800;
  }

  .kwitansi-mono {
    font-family: ui-monospace, SFMono-Regular, monospace;
    font-weight: 700;
  }

  .kwitansi-note {
    font-size: 12px;
    color: #475569;
  }

  .kwitansi-terbilang {
    background: #f8fafc;
    border: 1.5px dashed #cbd5e1;
    border-radius: 8px;
    padding: 8px 12px;
    font-size: 13px;
    font-style: italic;
    font-weight: 600;
    color: #334155;
  }

  .kwitansi-divider {
    border-top: 2px dashed #e2e8f0;
    margin: 20px 0 18px;
    position: relative;
    z-index: 1;
  }

  .kwitansi-footer {
    display: flex;
    justify-content: space-between;
    align-items: flex-end;
    gap: 24px;
    position: relative;
    z-index: 1;
  }

  .kwitansi-amount-label {
    font-size: 10.5px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    color: #64748b;
    margin-bottom: 6px;
  }

  .kwitansi-amount {
    display: inline-block;
    background: #062b66;
    color: #ffffff;
    border-bottom: 2.5px solid #c59b27;
    font-size: 20px;
    font-weight: 900;
    padding: 10px 24px;
    border-radius: 999px;
    font-variant-numeric: tabular-nums;
  }

  .kwitansi-stamp {
    margin-top: 12px;
    display: inline-flex;
    flex-direction: column;
    align-items: center;
    border: 2px double #059669;
    border-radius: 8px;
    padding: 4px 12px;
    color: #059669;
    font-size: 9px;
    line-height: 1.25;
  }

  .kwitansi-stamp strong {
    font-size: 11px;
    font-weight: 900;
  }

  .kwitansi-signature {
    text-align: center;
    min-width: 220px;
    font-size: 12.5px;
    color: #334155;
  }

  .kwitansi-signature p {
    margin: 0;
  }

  .kwitansi-sign-space {
    height: 54px;
  }

  .kwitansi-signer {
    font-weight: 800;
    color: #0f172a;
    border-bottom: 1px solid #334155;
    display: inline-block;
    padding: 0 10px 2px;
  }

  .kwitansi-signer-org {
    font-size: 11px;
    color: #64748b;
    margin-top: 3px;
  }

  .kwitansi-disclaimer {
    margin: 18px 0 0;
    padding-top: 10px;
    border-top: 1px solid #f1f5f9;
    font-size: 10.5px;
    color: #64748b;
    position: relative;
    z-index: 1;
  }

  @media print {
    html, body {
      background: #ffffff !important;
    }
    .no-print {
      display: none !important;
    }
    .kwitansi-stage {
      min-height: auto;
      padding: 0;
      display: block;
    }
    .kwitansi-paper {
      max-width: none;
      padding: 8mm 10mm;
      border-radius: 0;
    }
  }
`;
