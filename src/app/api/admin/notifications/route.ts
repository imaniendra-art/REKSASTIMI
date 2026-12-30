import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { getAdminQueueCounts } from "@/lib/admin-queue";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const session = await getSession();
    if (session?.role !== "admin") {
      return NextResponse.json({ message: "Akses ditolak" }, { status: 403 });
    }

    const summary = await getAdminQueueCounts();
    return NextResponse.json({ data: summary });
  } catch (error: any) {
    return NextResponse.json({ message: error.message || "Gagal memuat notifikasi" }, { status: 500 });
  }
}
