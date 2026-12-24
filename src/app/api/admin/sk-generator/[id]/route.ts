import { NextRequest, NextResponse } from "next/server";
import { isValidObjectId } from "mongoose";
import { connectMongoDB } from "@/lib/mongodb";
import { requireAdmin } from "@/lib/admin-auth";
import { RplSkDocument } from "@/models/RplSkDocument";
import { RplSkLampiran } from "@/models/RplSkLampiran";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { response } = await requireAdmin();
  if (response) return response;

  try {
    const { id } = await params;
    if (!isValidObjectId(id)) {
      return NextResponse.json({ message: "ID SK tidak valid" }, { status: 400 });
    }
    await connectMongoDB();

    const sk = await RplSkDocument.findById(id).lean();
    if (!sk) return NextResponse.json({ message: "SK tidak ditemukan" }, { status: 404 });

    const lampiran = await RplSkLampiran.find({ skDocumentId: id }).sort({ order: 1 }).lean();

    return NextResponse.json({ data: { sk, lampiran } });
  } catch (error: any) {
    return NextResponse.json({ message: error.message }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { session, response } = await requireAdmin();
  if (response) return response;

  try {
    const { id } = await params;
    if (!isValidObjectId(id)) {
      return NextResponse.json({ message: "ID SK tidak valid" }, { status: 400 });
    }
    const body = await req.json();

    await connectMongoDB();
    
    const sk = await RplSkDocument.findById(id);
    if (!sk) return NextResponse.json({ message: "SK tidak ditemukan" }, { status: 404 });

    if (sk.status === "FINAL") {
      return NextResponse.json({ message: "SK FINAL tidak boleh diedit langsung. Buat revisi terlebih dahulu." }, { status: 400 });
    }

    const allowedUpdate: Record<string, unknown> = { updatedBy: session.id };
    if (body.skNumber !== undefined) allowedUpdate.skNumber = body.skNumber;
    if (body.manualNumberOverride !== undefined) allowedUpdate.manualNumberOverride = Boolean(body.manualNumberOverride);
    if (body.title !== undefined) allowedUpdate.title = body.title;
    if (Array.isArray(body.konsideranMenimbang)) allowedUpdate.konsideranMenimbang = body.konsideranMenimbang;
    if (Array.isArray(body.dasarHukum)) allowedUpdate.dasarHukum = body.dasarHukum;
    if (Array.isArray(body.diktumMenetapkan)) allowedUpdate.diktumMenetapkan = body.diktumMenetapkan;
    if (Array.isArray(body.signers)) allowedUpdate.signers = body.signers;
    if (body.effectiveDate !== undefined) allowedUpdate.effectiveDate = body.effectiveDate;
    if (body.signerName !== undefined) allowedUpdate.signerName = body.signerName;
    if (body.signerTitle !== undefined) allowedUpdate.signerTitle = body.signerTitle;
    if (body.signerNidn !== undefined) allowedUpdate.signerNidn = body.signerNidn;
    if (body.notes !== undefined) allowedUpdate.notes = body.notes;

    const updated = await RplSkDocument.findByIdAndUpdate(id, { $set: allowedUpdate }, { new: true });

    return NextResponse.json({ message: "Draft SK berhasil diupdate", data: updated });
  } catch (error: any) {
    return NextResponse.json({ message: error.message }, { status: 500 });
  }
}
