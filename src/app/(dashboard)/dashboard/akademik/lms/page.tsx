import { LmsClient } from "../../admin/lms/LmsClient";

export const metadata = {
  title: "Manajemen Asesmen (LMS) | Akademik REKSA",
};

export default function AkademikLmsPage() {
  return (
    <div className="flex flex-col gap-6 w-full mx-auto">
      <LmsClient basePath="/dashboard/akademik/lms" />
    </div>
  );
}
