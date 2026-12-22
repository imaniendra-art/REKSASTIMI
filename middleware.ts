import { NextResponse, type NextRequest } from "next/server";
import { dashboardByRole } from "@/lib/roles";
import { sessionCookieName } from "@/lib/session-config";
import { verifySessionToken } from "@/lib/session-token";
import type { Role } from "@/types/roles";

const guardedPaths: Array<{ path: string; roles: Role[] }> = [
  { path: "/dashboard/admin", roles: ["admin"] },
  { path: "/dashboard/akademik", roles: ["admin", "akademik"] },
  { path: "/dashboard/keuangan", roles: ["admin", "keuangan"] },
  { path: "/dashboard/penilai", roles: ["penilai"] },
  { path: "/dashboard/mahasiswa", roles: ["mahasiswa"] }
];

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (!pathname.startsWith("/dashboard")) {
    return NextResponse.next();
  }

  const raw = request.cookies.get(sessionCookieName)?.value;
  const session = await verifySessionToken(raw);

  if (!session) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  const matchedPath = guardedPaths.find((item) => pathname === item.path || pathname.startsWith(`${item.path}/`));
  const canAccess = !matchedPath || matchedPath.roles.includes(session.role);

  if (!canAccess && pathname !== "/dashboard") {
    return NextResponse.redirect(new URL(dashboardByRole[session.role], request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard/:path*"]
};
