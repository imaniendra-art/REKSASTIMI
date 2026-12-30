import { redirect } from "next/navigation";

export default async function LegacySuratSanggahanRedirect({
  searchParams,
}: {
  searchParams: Promise<{ id?: string }>;
}) {
  const { id } = await searchParams;
  redirect(id ? `/mahasiswa/cetak-sanggahan?id=${encodeURIComponent(id)}` : "/mahasiswa/cetak-sanggahan");
}
