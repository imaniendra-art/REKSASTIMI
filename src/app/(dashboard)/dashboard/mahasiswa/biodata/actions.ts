"use server";

import { getSession } from "@/lib/session";
import { ApplicantProfile } from "@/models/ApplicantProfile";
import { Period } from "@/models/Period";
import { connectMongoDB } from "@/lib/mongodb";
import fs from "fs/promises";
import path from "path";
import { revalidatePath } from "next/cache";

export async function saveBiodata(formData: FormData) {
  try {
    const session = await getSession();
    if (!session || session.role !== "mahasiswa") {
      return { success: false, error: "Unauthorized" };
    }

    await connectMongoDB();

    let profile = await ApplicantProfile.findOne({ userId: session.id });
    if (!profile) {
      const activePeriod = await Period.findOne({ isActive: true }).lean();
      profile = await ApplicantProfile.create({
        userId: session.id,
        periodId: activePeriod?._id,
        periodName: activePeriod?.namaPeriode || "2025/2026 Ganjil",
        statusRpl: "PENDAFTARAN",
        statusPembayaran: "BELUM_BAYAR",
        identity: { fullName: (session.name || "").toUpperCase() },
        contact: { email: session.username?.includes("@") ? session.username.toUpperCase() : "" },
      });
    }

    // Parse Text Fields with Automatic Uppercase (no dummy fallback values)
    const rawDate = (formData.get("tanggal_lahir") as string)?.trim();
    const parsedDate = rawDate ? new Date(rawDate) : profile.identity?.dateOfBirth;
    const validDate = parsedDate && !Number.isNaN(new Date(parsedDate).getTime()) ? new Date(parsedDate) : undefined;

    const fullName = ((formData.get("nama_lengkap") as string)?.trim() || profile.identity?.fullName || "").toUpperCase();
    const nameOnCertificate = ((formData.get("nama_ijazah") as string)?.trim() || profile.identity?.nameOnCertificate || fullName).toUpperCase();
    const placeOfBirth = ((formData.get("tempat_lahir") as string)?.trim() || profile.identity?.placeOfBirth || "").toUpperCase();
    const rawGender = ((formData.get("jenis_kelamin") as string)?.trim() || profile.identity?.gender || "").toUpperCase();
    const gender = (rawGender === "P" ? "P" : rawGender === "L" ? "L" : "") as "" | "L" | "P";
    const religion = ((formData.get("agama") as string)?.trim() || profile.identity?.religion || "").toUpperCase();
    const motherName = ((formData.get("nama_ibu") as string)?.trim() || profile.identity?.motherName || "").toUpperCase();

    const rawCitizenship = ((formData.get("kewarganegaraan") as string)?.trim() || profile.identity?.citizenship || "WNI").toUpperCase();
    const citizenship = rawCitizenship === "WNA" ? "WNA" : "WNI";
    const nik = (formData.get("nik") as string)?.trim() || profile.identity?.nik || "";
    const nisn = (formData.get("nisn") as string)?.trim() || profile.identity?.nisn || "";
    const address = ((formData.get("alamat") as string)?.trim() || profile.contact?.address || "").toUpperCase();
    const village = ((formData.get("kelurahan") as string)?.trim() || profile.contact?.village || "").toUpperCase();
    const district = ((formData.get("kecamatan") as string)?.trim() || profile.contact?.district || "").toUpperCase();
    const email = ((formData.get("email") as string)?.trim() || profile.contact?.email || "").toUpperCase();
    const phone = (formData.get("no_hp") as string)?.trim() || profile.contact?.phone || "";

    // Update Identity & Contact
    profile.identity = {
      ...profile.identity,
      fullName,
      nameOnCertificate,
      placeOfBirth,
      dateOfBirth: validDate,
      gender,
      religion,
      motherName,
      citizenship,
      nik,
      nisn
    };

    profile.contact = {
      ...profile.contact,
      address,
      village,
      district,
      email,
      phone
    };

    // Handle File Uploads (Local for now)
    const uploadDir = path.join(process.cwd(), "public", "uploads", session.id);
    await fs.mkdir(uploadDir, { recursive: true });

    const fileFields = [
      { key: "file_kk", type: "kk" },
      { key: "file_ktp", type: "ktp" },
      { key: "file_akta", type: "akta" },
      { key: "file_ijazah", type: "ijazah" },
      { key: "file_dukung", type: "pendukung" },
      { key: "file_ttd", type: "ttd" }
    ];

    const currentDocs: any[] = ((profile.documents || []) as any[]).map((doc) => ({
      type: doc.type,
      fileName: doc.fileName,
      fileUrl: doc.fileUrl,
      validationStatus: doc.validationStatus,
      note: doc.note,
      uploadedAt: doc.uploadedAt,
    }));

    const allowedExts = new Set([".jpg", ".jpeg", ".png", ".webp", ".pdf"]);
    const maxFileSize = 10 * 1024 * 1024;
    const extByMime: Record<string, string> = {
      "image/jpeg": ".jpg",
      "image/jpg": ".jpg",
      "image/png": ".png",
      "image/webp": ".webp",
      "application/pdf": ".pdf",
    };

    for (const field of fileFields) {
      const file = formData.get(field.key) as File | null;
      
      if (file && file.size > 0) {
        if (file.size > maxFileSize) {
          return { success: false, error: `Ukuran file ${field.type.toUpperCase()} maksimal 10 MB.` };
        }
        const safeExt = extByMime[file.type] || path.extname(file.name).toLowerCase();
        if (!allowedExts.has(safeExt) || !extByMime[file.type]) {
          return { success: false, error: `Format file ${field.type.toUpperCase()} harus JPG, PNG, WEBP, atau PDF.` };
        }

        const bytes = await file.arrayBuffer();
        const buffer = Buffer.from(bytes);
        
        const fileName = `${field.type}_${Date.now()}${safeExt}`;
        const filePath = path.join(uploadDir, fileName);
        
        await fs.writeFile(filePath, buffer);
        
        const fileUrl = `/uploads/${session.id}/${fileName}`;
        
        // Check if doc type already exists
        const docIndex = currentDocs.findIndex((d: any) => d.type === field.type);
        if (docIndex > -1) {
          currentDocs[docIndex] = {
            ...currentDocs[docIndex],
            fileName: file.name,
            fileUrl,
            uploadedAt: new Date()
          };
        } else {
          currentDocs.push({
            type: field.type,
            fileName: file.name,
            fileUrl,
            validationStatus: "menunggu",
            uploadedAt: new Date()
          });
        }
      }
    }

    profile.documents = currentDocs as any;
    const updatePayload: any = {
      identity: profile.identity,
      contact: profile.contact,
      documents: currentDocs,
    };
    await ApplicantProfile.updateOne(
      { _id: profile._id },
      { $set: updatePayload }
    );

    revalidatePath("/dashboard/mahasiswa/biodata");
    revalidatePath("/dashboard/mahasiswa");

    return {
      success: true,
      data: {
        identity: profile.identity,
        contact: profile.contact
      }
    };
  } catch (error: any) {
    console.error("saveBiodata Error:", error);
    return { success: false, error: error.message || "Terjadi kesalahan sistem saat menyimpan biodata." };
  }
}
