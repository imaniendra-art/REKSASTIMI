import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { connectMongoDB } from "@/lib/mongodb";
import { Payment } from "@/models/Payment";
import { ApplicantProfile } from "@/models/ApplicantProfile";
import { getFinanceSettings } from "@/lib/finance-settings";
import { isRegistrationPaymentType } from "@/lib/payment-types";
import { revalidatePath } from "next/cache";
import fs from "fs";
import path from "path";

function sanitizeSlug(name: string): string {
  return name
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "") // remove accents/diacritics
    .replace(/[^a-z0-9]/g, "_")      // replace non-alphanumeric with _
    .replace(/_+/g, "_")             // remove redundant underscores
    .replace(/^_|_$/g, "");          // trim leading/trailing underscores
}

export async function POST(req: Request) {
  try {
    const session = await getSession();
    if (!session?.id || session.role !== "mahasiswa") {
      return NextResponse.json({ success: false, error: "Sesi tidak valid atau telah berakhir. Silakan login kembali." }, { status: 401 });
    }

    const formData = await req.formData();
    const jenis = (formData.get("jenis") as string) || "";
    const tanggalBayar = (formData.get("tanggal_bayar") as string) || "";
    const nominal = (formData.get("nominal") as string) || "";
    const keterangan = (formData.get("keterangan") as string) || "";
    const fileBukti = formData.get("bukti") as File | null;

    if (!jenis || !tanggalBayar || !nominal || !fileBukti || fileBukti.size === 0) {
      return NextResponse.json({ success: false, error: "Data pembayaran dan file bukti transfer wajib diisi." }, { status: 400 });
    }

    const nominalNumber = Number(nominal);
    if (!Number.isFinite(nominalNumber) || nominalNumber <= 0) {
      return NextResponse.json({ success: false, error: "Nominal pembayaran harus lebih dari 0." }, { status: 400 });
    }

    if (fileBukti.size > 25 * 1024 * 1024) {
      return NextResponse.json({ success: false, error: "Ukuran file bukti pembayaran maksimal 25 MB." }, { status: 400 });
    }

    const validTypes = ["image/jpeg", "image/jpg", "image/png", "image/webp", "application/pdf"];
    if (!validTypes.includes(fileBukti.type)) {
      return NextResponse.json({ success: false, error: "Format file bukti pembayaran tidak didukung. Gunakan JPG, PNG, atau PDF." }, { status: 400 });
    }

    const isPendaftaran = isRegistrationPaymentType(jenis) || jenis.toLowerCase().includes("pendaftaran");
    if (isPendaftaran) {
      const financeSettings = await getFinanceSettings();
      const minFee = financeSettings.registrationFee || 250000;
      if (nominalNumber < minFee) {
        return NextResponse.json(
          { success: false, error: `Nominal pembayaran awal minimal Rp ${minFee.toLocaleString("id-ID")}.` },
          { status: 400 }
        );
      }
    }
    const fileKtp = formData.get("file_ktp") as File | null;
    const fileKk = formData.get("file_kk") as File | null;
    const fileAkta = formData.get("file_akta") as File | null;
    const fileIjazah = formData.get("file_ijazah") as File | null;

    if (isPendaftaran) {
      if (!fileKtp || fileKtp.size === 0) {
        return NextResponse.json({ success: false, error: "Foto / Scan KTP Asli wajib diunggah untuk pendaftaran." }, { status: 400 });
      }
      if (!fileKk || fileKk.size === 0) {
        return NextResponse.json({ success: false, error: "Foto / Scan Kartu Keluarga (KK) wajib diunggah untuk pendaftaran." }, { status: 400 });
      }
      if (!fileAkta || fileAkta.size === 0) {
        return NextResponse.json({ success: false, error: "Foto / Scan Akta Kelahiran wajib diunggah untuk pendaftaran." }, { status: 400 });
      }
      if (!fileIjazah || fileIjazah.size === 0) {
        return NextResponse.json({ success: false, error: "Foto / Scan Ijazah SMA/Sederajat wajib diunggah untuk pendaftaran." }, { status: 400 });
      }
    }

    await connectMongoDB();

    // Determine clean student name slug (e.g. budi_santoso)
    const profile = await ApplicantProfile.findOne({ userId: session.id });
    const rawName = (profile as any)?.identity?.fullName || session.name || session.username || "mahasiswa";
    const slugName = sanitizeSlug(rawName) || "mahasiswa";

    // 1. Setup upload directories
    const keuanganUploadDir = path.join(process.cwd(), "public", "uploads", "keuangan");
    if (!fs.existsSync(keuanganUploadDir)) {
      fs.mkdirSync(keuanganUploadDir, { recursive: true });
    }

    const studentUploadDir = path.join(process.cwd(), "public", "uploads", session.id);
    if (!fs.existsSync(studentUploadDir)) {
      fs.mkdirSync(studentUploadDir, { recursive: true });
    }

    const extByType: Record<string, string> = {
      "image/jpeg": "jpg",
      "image/jpg": "jpg",
      "image/png": "png",
      "image/webp": "webp",
      "application/pdf": "pdf",
    };

    // 2. Save payment receipt file with standardized naming: pendaftaran_nama.ext
    const buktiExt = extByType[fileBukti.type] ?? "jpg";
    const buktiFilename = isPendaftaran
      ? `pendaftaran_${slugName}.${buktiExt}`
      : `bayar_${slugName}_${Date.now()}.${buktiExt}`;

    const buktiFilePath = path.join(keuanganUploadDir, buktiFilename);
    const buktiBuffer = Buffer.from(await fileBukti.arrayBuffer());
    fs.writeFileSync(buktiFilePath, buktiBuffer);
    const buktiUrl = `/uploads/keuangan/${buktiFilename}`;

    // 3. Save mandatory student registration documents with standardized naming:
    // ktp_nama.ext, kk_nama.ext, akta_nama.ext, ijazah_nama.ext
    const currentDocs: any[] = ((profile?.documents || []) as any[]).map((d) => ({
      type: d.type,
      fileName: d.fileName,
      fileUrl: d.fileUrl,
      validationStatus: d.validationStatus,
      note: d.note,
      uploadedAt: d.uploadedAt,
    }));

    const docItems = [
      { key: "ktp", file: fileKtp },
      { key: "kk", file: fileKk },
      { key: "akta", file: fileAkta },
      { key: "ijazah", file: fileIjazah },
    ];

    for (const item of docItems) {
      if (item.file && item.file.size > 0) {
        const docExt = extByType[item.file.type] ?? "jpg";
        const docFilename = `${item.key}_${slugName}.${docExt}`;
        const docPath = path.join(studentUploadDir, docFilename);
        const docBuffer = Buffer.from(await item.file.arrayBuffer());
        fs.writeFileSync(docPath, docBuffer);
        const docUrl = `/uploads/${session.id}/${docFilename}`;

        const existingIdx = currentDocs.findIndex((d) => d.type === item.key);
        if (existingIdx > -1) {
          currentDocs[existingIdx] = {
            ...currentDocs[existingIdx],
            fileName: docFilename,
            fileUrl: docUrl,
            validationStatus: "menunggu",
            uploadedAt: new Date(),
          };
        } else {
          currentDocs.push({
            type: item.key,
            fileName: docFilename,
            fileUrl: docUrl,
            validationStatus: "menunggu",
            uploadedAt: new Date(),
          });
        }
      }
    }

    // 4. Create Payment document
    await Payment.create({
      userId: session.id,
      jenisPembayaran: jenis,
      tanggalBayar: new Date(tanggalBayar),
      nominal: nominalNumber,
      keterangan: keterangan || (isPendaftaran ? "Pembayaran Pendaftaran RPL STIMI YAPMI" : "-"),
      buktiBayar: buktiUrl,
      statusVerifikasi: "Proses",
    });

    // 5. Update ApplicantProfile documents & status (updateOne aman dari cache enum Mongoose)
    if (profile) {
      const updateSet: Record<string, unknown> = {};
      if (docItems.some((item) => item.file && item.file.size > 0)) {
        updateSet.documents = currentDocs;
      }
      if (isPendaftaran && (!profile.statusPembayaran || profile.statusPembayaran === "BELUM_BAYAR" || profile.statusPembayaran === "DITOLAK")) {
        updateSet.statusPembayaran = "PROSES";
        updateSet["progress.paymentStatus"] = "PROSES";
      }
      if (Object.keys(updateSet).length > 0) {
        await ApplicantProfile.updateOne({ _id: profile._id }, { $set: updateSet });
      }
    }

    revalidatePath("/dashboard/mahasiswa/keuangan");
    revalidatePath("/dashboard/mahasiswa");
    revalidatePath("/dashboard/layout");

    return NextResponse.json({
      success: true,
      data: {
        buktiUrl,
        buktiFilename,
      },
    });
  } catch (error: any) {
    console.error("Error upload pembayaran:", error);
    return NextResponse.json({
      success: false,
      error: error.message || "Gagal memproses pembayaran dan berkas.",
    }, { status: 500 });
  }
}
