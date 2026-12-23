import { LmsDetailClient } from "../../../admin/lms/[id]/LmsDetailClient";

export const metadata = {
  title: "Kelola Modul Asesmen | Akademik REKSA",
};

export default async function AkademikLmsDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = await params;
  return (
    <div className="flex flex-col gap-6 w-full mx-auto">
      <LmsDetailClient moduleId={resolvedParams.id} basePath="/dashboard/akademik/lms" />
    </div>
  );
}
