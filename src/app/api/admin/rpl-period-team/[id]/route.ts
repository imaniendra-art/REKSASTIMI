import { NextRequest, NextResponse } from "next/server";
import { isValidObjectId } from "mongoose";
import { connectMongoDB } from "@/lib/mongodb";
import { requireAdmin } from "@/lib/admin-auth";
import { RplPeriodTeam } from "@/models/RplPeriodTeam";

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
    if (body.userId !== undefined) {
      if (body.userId !== null && !isValidObjectId(body.userId)) {
        return NextResponse.json({ message: "userId tidak valid" }, { status: 400 });
      }
      allowedUpdate.userId = body.userId;
    }
    if (body.nama !== undefined) allowedUpdate.nama = body.nama;
    if (body.jabatanDalamTim !== undefined) allowedUpdate.jabatanDalamTim = body.jabatanDalamTim;
    if (body.unsur !== undefined) allowedUpdate.unsur = body.unsur;
    if (typeof body.isActive === "boolean") allowedUpdate.isActive = body.isActive;

    if (Object.keys(allowedUpdate).length === 0) {
      return NextResponse.json({ message: "Tidak ada field valid untuk diperbarui" }, { status: 400 });
    }

    await connectMongoDB();
    const updated = await RplPeriodTeam.findByIdAndUpdate(
      id,
      { $set: allowedUpdate },
      { new: true, runValidators: true }
    );
    if (!updated) {
      return NextResponse.json({ message: "Anggota tim tidak ditemukan" }, { status: 404 });
    }

    return NextResponse.json({ message: "Data berhasil diupdate", data: updated });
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
    // Soft delete / hide or hard delete based on preference. Let's hard delete for simplicity here
    await RplPeriodTeam.findByIdAndDelete(id);

    return NextResponse.json({ message: "Anggota berhasil dihapus" });
  } catch (error: any) {
    return NextResponse.json({ message: error.message }, { status: 500 });
  }
}
