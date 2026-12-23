import { LmsMonitoringClient } from "../../../admin/lms/monitoring/LmsMonitoringClient";

export const metadata = {
  title: "Monitoring & Audit Skor LMS | Akademik REKSA",
};

export default function AkademikLmsMonitoringPage() {
  return (
    <div className="flex flex-col gap-6 w-full mx-auto">
      <LmsMonitoringClient basePath="/dashboard/akademik/lms" />
    </div>
  );
}
