import { NextResponse } from "next/server";
import { isValidObjectId } from "mongoose";
import { connectMongoDB } from "@/lib/mongodb";
import { requireRoles } from "@/lib/admin-auth";
import { MatkulCpmk } from "@/models/MatkulCpmk";

export async function DELETE(req: Request, { params }: { params: Promise<{ cpmkId: string }> }) {
  const { response } = await requireRoles(["admin", "akademik"]);
  if (response) return response;

  try {
    await connectMongoDB();
    const { cpmkId } = await params;

    if (!isValidObjectId(cpmkId)) {
      return NextResponse.json({ error: "Invalid CPMK ID" }, { status: 400 });
    }
    const cpmk = await MatkulCpmk.findByIdAndDelete(cpmkId);
    
    if (!cpmk) {
      return NextResponse.json({ error: "CPMK not found" }, { status: 404 });
    }

    return NextResponse.json({ message: "CPMK deleted" }, { status: 200 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
