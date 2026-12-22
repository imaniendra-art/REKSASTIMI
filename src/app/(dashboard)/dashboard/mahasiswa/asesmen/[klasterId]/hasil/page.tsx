import { ensureRegistrationPayment } from "@/lib/payment-guard";
import { getSession } from "@/lib/session";
import { redirect } from "next/navigation";
import { connectMongoDB } from "@/lib/mongodb";
import { AssessmentAttempt } from "@/models/AssessmentAttempt";
import { Klaster } from "@/models/Klaster";
import { PageHero } from "@/components/dashboard/UIComponents";
import { IconPrinter } from "@/components/dashboard/DashboardIcons";
import Link from "next/link";

export default async function MahasiswaHasilAsesmenPage({ params }: { params: Promise<{ klasterId: string }> }) {
  const session = await getSession();
  if (!session) redirect("/login");
  await ensureRegistrationPayment(session.id);

  const resolvedParams = await params;
  await connectMongoDB();

  const klaster = (await Klaster.findById(resolvedParams.klasterId).lean()) as { namaKlaster?: string } | null;
  const attempt = (await AssessmentAttempt.findOne({ userId: session.id, klasterId: resolvedParams.klasterId }).lean()) as {
    submittedAt: string | Date;
    matkulResults?: Array<{ matkulId: unknown; matkulName: string; finalScore: number; finalGrade: string }>;
  } | null;

  if (!klaster || !attempt) {
    redirect("/dashboard/mahasiswa/asesmen");
  }

  const matkulResults = attempt.matkulResults || [];

  return (
    <div style={{ width: "100%", paddingBottom: 32 }}>
      <PageHero
        tone="primary"
        title={klaster.namaKlaster || "Hasil Asesmen"}
        subtitle="Rincian hasil evaluasi kemampuan untuk rumpun ilmu ini."
        rightContent={
          <Link href="/dashboard/mahasiswa/asesmen" className="reksa-btn reksa-btn-secondary">
            Kembali ke Asesmen
          </Link>
        }
      />

      <div className="md-card" style={{ padding: "24px", borderRadius: 12 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12, marginBottom: 20 }}>
          <h2 style={{ fontSize: 16, fontWeight: 700, color: "var(--md-on-surface)", margin: 0 }}>
            Rekapitulasi Nilai Mata Kuliah
          </h2>
          <span
            style={{
              fontSize: 12,
              fontWeight: 700,
              background: "var(--md-success-container)",
              color: "var(--md-success)",
              padding: "5px 12px",
              borderRadius: 6,
            }}
          >
            Selesai pada{" "}
            {new Date(attempt.submittedAt).toLocaleDateString("id-ID", {
              day: "numeric",
              month: "long",
              year: "numeric",
              hour: "2-digit",
              minute: "2-digit",
            })}
          </span>
        </div>

        <div style={{ display: "grid", gap: 12 }}>
          {matkulResults.map((res) => (
            <div
              key={String(res.matkulId)}
              style={{
                border: "1px solid var(--md-outline-variant)",
                background: "var(--md-surface-2)",
                borderRadius: 10,
                padding: "16px 20px",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: 12,
              }}
            >
              <div>
                <h3 style={{ fontSize: 14, fontWeight: 700, color: "var(--md-on-surface)", margin: 0 }}>
                  {res.matkulName}
                </h3>
              </div>

              <div style={{ textAlign: "right" }}>
                <div style={{ display: "flex", alignItems: "baseline", gap: 6, justifyContent: "flex-end" }}>
                  <span style={{ fontSize: 28, fontWeight: 700, color: "var(--md-primary)", lineHeight: 1, fontVariantNumeric: "tabular-nums" }}>
                    {res.finalScore}
                  </span>
                  <span style={{ fontSize: 16, fontWeight: 700, color: "var(--md-on-surface-variant)" }}>
                    ({res.finalGrade})
                  </span>
                </div>
                <p style={{ fontSize: 12, fontWeight: 600, color: "var(--md-on-surface-variant)", margin: "4px 0 0", textTransform: "uppercase" }}>
                  Nilai Akhir
                </p>
              </div>
            </div>
          ))}
        </div>

        <div style={{ marginTop: 28, display: "flex", gap: 12, justifyContent: "center", flexWrap: "wrap" }}>
          <Link href="/dashboard/mahasiswa/asesmen" className="reksa-btn reksa-btn-secondary">
            Kembali ke Asesmen
          </Link>
          <Link
            href={`/mahasiswa/cetak-sertifikat/${resolvedParams.klasterId}`}
            target="_blank"
            className="reksa-btn reksa-btn-primary"
          >
            <IconPrinter size={15} />
            <span>Lihat & Cetak Sertifikat</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
