import fs from "fs/promises";
import path from "path";
import { NextRequest, NextResponse } from "next/server";
import { connectMongoDB } from "@/lib/mongodb";
import { getSession } from "@/lib/session";
import { Payment } from "@/models/Payment";

export const dynamic = "force-dynamic";

const MIME_BY_EXT: Record<string, string> = {
  ".pdf": "application/pdf",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".gif": "image/gif",
};

const STAFF_ROLES = new Set(["admin", "keuangan", "akademik", "penilai"]);

export async function GET(req: NextRequest) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ message: "Autentikasi diperlukan." }, { status: 401 });
  }

  const fileParam = (req.nextUrl.searchParams.get("file") || "").trim();
  const isDownload = req.nextUrl.searchParams.get("download") === "1";
  const isJsonPreview = req.nextUrl.searchParams.get("format") === "json";

  if (!fileParam.startsWith("/uploads/")) {
    return NextResponse.json({ message: "Path file tidak valid." }, { status: 400 });
  }

  const uploadsRoot = path.resolve(process.cwd(), "public", "uploads");
  const relativePath = fileParam.replace(/^\/uploads\//, "");
  const resolvedPath = path.resolve(uploadsRoot, relativePath);

  if (!resolvedPath.startsWith(uploadsRoot + path.sep)) {
    return NextResponse.json({ message: "Akses path ditolak." }, { status: 403 });
  }

  const ext = path.extname(resolvedPath).toLowerCase();
  const contentType = MIME_BY_EXT[ext];
  if (!contentType) {
    return NextResponse.json({ message: "Format file tidak didukung untuk pratinjau." }, { status: 400 });
  }

  // Ownership check for mahasiswa
  if (!STAFF_ROLES.has(session.role)) {
    if (session.role !== "mahasiswa") {
      return NextResponse.json({ message: "Akses ditolak." }, { status: 403 });
    }

    const ownFolderPrefix = path.resolve(uploadsRoot, session.id) + path.sep;
    const lmsFolderPrefix = path.resolve(uploadsRoot, "lms") + path.sep;
    const isInsideOwnFolder = resolvedPath.startsWith(ownFolderPrefix);
    const isLmsMaterial = resolvedPath.startsWith(lmsFolderPrefix);

    if (!isInsideOwnFolder && !isLmsMaterial) {
      await connectMongoDB();
      const ownsPayment = await Payment.exists({
        userId: session.id,
        buktiBayar: fileParam,
      });

      if (!ownsPayment) {
        return NextResponse.json({ message: "Akses ditolak." }, { status: 403 });
      }
    }
  }

  try {
    const fileBuffer = await fs.readFile(resolvedPath);
    const safeFileName = path.basename(resolvedPath).replace(/["\r\n]/g, "_");

    if (isJsonPreview) {
      return NextResponse.json(
        {
          contentType,
          fileName: safeFileName,
          data: fileBuffer.toString("base64"),
        },
        {
          status: 200,
          headers: {
            "X-Content-Type-Options": "nosniff",
            "Cache-Control": "private, max-age=300",
          },
        }
      );
    }

    const disposition = isDownload ? "attachment" : "inline";

    return new NextResponse(fileBuffer, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Content-Disposition": `${disposition}; filename="${safeFileName}"`,
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "private, max-age=300",
      },
    });
  } catch (err: any) {
    if (err?.code === "ENOENT") {
      return NextResponse.json({ message: "File tidak ditemukan." }, { status: 404 });
    }
    console.error("Error previewing file:", err);
    return NextResponse.json({ message: "Gagal membaca file." }, { status: 500 });
  }
}
