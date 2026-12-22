import { isRole } from "@/lib/roles";
import type { SessionUser } from "@/lib/session-config";

const SESSION_TTL_SECONDS = 60 * 60 * 8;
const MIN_SECRET_LENGTH = 32;

type SessionTokenPayload = SessionUser & {
  exp: number;
};

function getSessionSecret(): string {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < MIN_SECRET_LENGTH) {
    throw new Error("SESSION_SECRET belum dikonfigurasi dengan benar (minimal 32 karakter).");
  }
  return secret;
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function base64UrlToBytes(input: string): Uint8Array {
  const base64 = input.replace(/-/g, "+").replace(/_/g, "/");
  const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), "=");
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function constantTimeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a[i] ^ b[i];
  }
  return diff === 0;
}

async function importHmacKey(secret: string): Promise<CryptoKey> {
  const encoder = new TextEncoder();
  return crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
}

async function signPayload(payloadB64: string, secret: string): Promise<Uint8Array> {
  const key = await importHmacKey(secret);
  const encoder = new TextEncoder();
  const signature = await crypto.subtle.sign("HMAC", key, encoder.encode(payloadB64));
  return new Uint8Array(signature);
}

export async function signSessionToken(user: SessionUser): Promise<string> {
  const secret = getSessionSecret();
  const payload: SessionTokenPayload = {
    id: user.id,
    name: user.name,
    username: user.username,
    role: user.role,
    exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS
  };

  const encoder = new TextEncoder();
  const payloadB64 = bytesToBase64Url(encoder.encode(JSON.stringify(payload)));
  const signature = await signPayload(payloadB64, secret);
  return `${payloadB64}.${bytesToBase64Url(signature)}`;
}

export async function verifySessionToken(token: string | undefined): Promise<SessionUser | null> {
  if (!token) return null;

  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < MIN_SECRET_LENGTH) {
    return null;
  }

  const parts = token.split(".");
  if (parts.length !== 2 || !parts[0] || !parts[1]) {
    return null;
  }

  try {
    const [payloadB64, sigB64] = parts;
    const expectedSig = await signPayload(payloadB64, secret);
    const actualSig = base64UrlToBytes(sigB64);

    if (!constantTimeEqual(expectedSig, actualSig)) {
      return null;
    }

    const decoder = new TextDecoder();
    const parsed = JSON.parse(decoder.decode(base64UrlToBytes(payloadB64))) as Partial<SessionTokenPayload>;

    if (
      typeof parsed.id !== "string" ||
      !parsed.id ||
      typeof parsed.username !== "string" ||
      !parsed.username ||
      typeof parsed.name !== "string" ||
      !isRole(parsed.role) ||
      typeof parsed.exp !== "number" ||
      parsed.exp <= Math.floor(Date.now() / 1000)
    ) {
      return null;
    }

    return {
      id: parsed.id,
      name: parsed.name,
      username: parsed.username,
      role: parsed.role
    };
  } catch {
    return null;
  }
}

export { SESSION_TTL_SECONDS };
