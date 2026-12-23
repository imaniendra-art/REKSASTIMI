import { cache } from "react";
import { cookies } from "next/headers";
import { isValidObjectId } from "mongoose";
import { connectMongoDB } from "@/lib/mongodb";
import { isRole } from "@/lib/roles";
import { adminReturnCookieName, sessionCookieName, type SessionUser } from "@/lib/session-config";
import { SESSION_TTL_SECONDS, signSessionToken, verifySessionToken } from "@/lib/session-token";
import { User } from "@/models/User";

export async function setSession(user: SessionUser) {
  const cookieStore = await cookies();
  const token = await signSessionToken(user);
  cookieStore.set(sessionCookieName, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_TTL_SECONDS
  });
}

export async function clearSession() {
  const cookieStore = await cookies();
  cookieStore.delete(sessionCookieName);
  cookieStore.delete(adminReturnCookieName);
}

export async function setAdminReturnSession(user: SessionUser) {
  const cookieStore = await cookies();
  const token = await signSessionToken(user);
  cookieStore.set(adminReturnCookieName, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_TTL_SECONDS
  });
}

export async function clearAdminReturnSession() {
  const cookieStore = await cookies();
  cookieStore.delete(adminReturnCookieName);
}

export const getAdminReturnSession = cache(async (): Promise<SessionUser | null> => {
  const cookieStore = await cookies();
  const raw = cookieStore.get(adminReturnCookieName)?.value;
  const verified = await verifySessionToken(raw);
  if (!verified || verified.role !== "admin" || !isValidObjectId(verified.id)) {
    return null;
  }

  await connectMongoDB();
  const dbUser = await User.findById(verified.id)
    .select("name username role status")
    .lean();

  if (!dbUser || dbUser.status !== "aktif" || dbUser.role !== "admin") {
    return null;
  }

  return {
    id: dbUser._id.toString(),
    name: dbUser.name,
    username: dbUser.username,
    role: "admin"
  };
});

export const getSession = cache(async (): Promise<SessionUser | null> => {
  const cookieStore = await cookies();
  const raw = cookieStore.get(sessionCookieName)?.value;

  const verified = await verifySessionToken(raw);
  if (!verified || !isValidObjectId(verified.id)) {
    return null;
  }

  await connectMongoDB();
  const dbUser = await User.findById(verified.id)
    .select("name username role status")
    .lean();

  if (!dbUser || dbUser.status !== "aktif" || !isRole(dbUser.role)) {
    return null;
  }

  return {
    id: dbUser._id.toString(),
    name: dbUser.name,
    username: dbUser.username,
    role: dbUser.role
  };
});

export type { SessionUser };
