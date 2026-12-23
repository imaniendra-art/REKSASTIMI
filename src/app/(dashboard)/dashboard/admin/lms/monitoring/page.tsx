import { LmsMonitoringClient } from "./LmsMonitoringClient";

export const metadata = {
  title: "Monitoring & Audit Skor LMS | REKSA",
};

export default function AdminLmsMonitoringPage() {
  return (
    <div className="flex flex-col gap-6 w-full mx-auto">
      <LmsMonitoringClient basePath="/dashboard/admin/lms" />
    </div>
  );
}
