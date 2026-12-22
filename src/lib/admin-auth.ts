import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import type { Role } from "@/types/roles";

export async function requireRoles(allowedRoles: Role[]) {
  const session = await getSession();

  if (!session) {
    return {
      session: null,
      response: NextResponse.json({ message: "Autentikasi diperlukan." }, { status: 401 })
    };
  }

  if (!allowedRoles.includes(session.role)) {
    return {
      session: null,
      response: NextResponse.json({ message: "Akses ditolak." }, { status: 403 })
    };
  }

  return { session, response: null };
}

export async function requireAdmin() {
  return requireRoles(["admin"]);
}
