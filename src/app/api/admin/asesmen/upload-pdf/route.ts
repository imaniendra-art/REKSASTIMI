import { NextRequest, NextResponse } from "next/server";
import { promises as fs } from "fs";
import path from "path";
import { v4 as uuidv4 } from "uuid";
import { requireRoles } from "@/lib/admin-auth";

export const dynamic = "force-dynamic";

const MAX_PDF_BYTES = 20 * 1024 * 1024; // 20 MB

export async function POST(req: NextRequest) {
  const { response } = await requireRoles(["admin", "akademik"]);
  if (response) return response;

  try {
    const formData = await req.formData();
    const file = formData.get("file") as File | null;

    if (!file) {
      return NextResponse.json({ message: "File PDF tidak ditemukan." }, { status: 400 });
    }

    const lowerName = file.name.toLowerCase();
    if (file.type !== "application/pdf" && !lowerName.endsWith(".pdf")) {
      return NextResponse.json({ message: "Hanya file format PDF yang diperbolehkan." }, { status: 400 });
    }

    if (file.size === 0 || file.size > MAX_PDF_BYTES) {
      return NextResponse.json({ message: "Ukuran file PDF maksimal 20 MB." }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    // Validasi magic bytes PDF (%PDF-)
    const header = buffer.subarray(0, 5).toString("ascii");
    if (header !== "%PDF-") {
      return NextResponse.json({ message: "File tidak valid atau rusak (bukan dokumen PDF asli)." }, { status: 400 });
    }

    const filename = `modul_${uuidv4()}.pdf`;
    const uploadDir = path.join(process.cwd(), "public", "uploads", "lms");
    await fs.mkdir(uploadDir, { recursive: true });

    const filepath = path.join(uploadDir, filename);
    await fs.writeFile(filepath, buffer);

    const fileUrl = `/uploads/lms/${filename}`;
    return NextResponse.json({
      message: "Modul PDF berhasil diunggah.",
      data: {
        url: fileUrl,
        previewUrl: `/api/files/preview?file=${encodeURIComponent(fileUrl)}`,
        originalName: file.name,
        size: file.size,
      },
    });
  } catch (error) {
    console.error("Error uploading LMS PDF:", error);
    return NextResponse.json({ message: "Gagal mengunggah modul PDF." }, { status: 500 });
  }
}
