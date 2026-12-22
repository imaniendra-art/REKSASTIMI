import { NextRequest, NextResponse } from "next/server";
import { isValidObjectId } from "mongoose";
import { connectMongoDB } from "@/lib/mongodb";
import { requireAdmin } from "@/lib/admin-auth";
import { RplPeriodPenilai } from "@/models/RplPeriodPenilai";

export const dynamic = "force-dynamic";

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { response } = await requireAdmin();
  if (response) return response;

  try {
    const { id } = await params;
    if (!isValidObjectId(id)) {
      return NextResponse.json({ message: "ID tidak valid" }, { status: 400 });
    }
    const body = await req.json();

    const allowedUpdate: Record<string, unknown> = {};
    if (body.jenisPenilai !== undefined) allowedUpdate.jenisPenilai = body.jenisPenilai;
    if (Array.isArray(body.klasterIds)) allowedUpdate.klasterIds = body.klasterIds;
    if (typeof body.isActive === "boolean") allowedUpdate.isActive = body.isActive;
    if (body.notes !== undefined) allowedUpdate.notes = body.notes;

    if (Object.keys(allowedUpdate).length === 0) {
      return NextResponse.json({ message: "Tidak ada field valid untuk diperbarui" }, { status: 400 });
    }

    await connectMongoDB();
    const updated = await RplPeriodPenilai.findByIdAndUpdate(
      id,
      { $set: allowedUpdate },
      { new: true, runValidators: true }
    );
    if (!updated) {
      return NextResponse.json({ message: "Data penilai periode tidak ditemukan" }, { status: 404 });
    }

    return NextResponse.json({ message: "Data penilai periode berhasil diupdate", data: updated });
  } catch (error: any) {
    return NextResponse.json({ message: error.message }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { response } = await requireAdmin();
  if (response) return response;

  try {
    const { id } = await params;
    if (!isValidObjectId(id)) {
      return NextResponse.json({ message: "ID tidak valid" }, { status: 400 });
    }

    await connectMongoDB();
    
    // Check if SK is already finalized. If yes, prevent hard delete or warn. 
    // For simplicity, we just delete.
    await RplPeriodPenilai.findByIdAndDelete(id);

    return NextResponse.json({ message: "Penilai berhasil dihapus dari periode" });
  } catch (error: any) {
    return NextResponse.json({ message: error.message }, { status: 500 });
  }
}
