import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import type { Role } from "@booking/domain";
import type { AuthSession } from "./types";

export const SESSION_COOKIE = "bp_session";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 14; // 14 days

type SessionPayload = AuthSession & {
  exp: number;
  iat: number;
};

function getAuthSecret(): string {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 16) {
    // Deterministic local/CI fallback so memory-mock works without secrets.
    return "dev-only-auth-secret-change-me";
  }
  return secret;
}

function encodePayload(payload: SessionPayload): string {
  return Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
}

function decodePayload(encoded: string): SessionPayload | null {
  try {
    const json = Buffer.from(encoded, "base64url").toString("utf8");
    return JSON.parse(json) as SessionPayload;
  } catch {
    return null;
  }
}

function sign(encodedPayload: string): string {
  return createHmac("sha256", getAuthSecret())
    .update(encodedPayload)
    .digest("base64url");
}

function verifySignature(encodedPayload: string, signature: string): boolean {
  const expected = sign(encodedPayload);
  const a = Buffer.from(expected);
  const b = Buffer.from(signature);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

export function serializeSessionToken(session: AuthSession): string {
  const now = Math.floor(Date.now() / 1000);
  const payload: SessionPayload = {
    ...session,
    iat: now,
    exp: now + SESSION_TTL_SECONDS,
  };
  const encoded = encodePayload(payload);
  return `${encoded}.${sign(encoded)}`;
}

export function parseSessionToken(token: string): AuthSession | null {
  const [encoded, signature] = token.split(".");
  if (!encoded || !signature) return null;
  if (!verifySignature(encoded, signature)) return null;

  const payload = decodePayload(encoded);
  if (!payload) return null;
  if (payload.exp * 1000 < Date.now()) return null;
  if (!payload.userId || !payload.email || !Array.isArray(payload.roles)) {
    return null;
  }

  return {
    userId: payload.userId,
    email: payload.email,
    roles: payload.roles as Role[],
    companyId: payload.companyId ?? null,
  };
}

function cookieOptions(maxAge: number) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge,
  };
}

export async function getSession(): Promise<AuthSession | null> {
  const jar = await cookies();
  const raw = jar.get(SESSION_COOKIE)?.value;
  if (!raw) return null;
  return parseSessionToken(raw);
}

export async function createSession(
  session: AuthSession,
): Promise<{ setCookie: string; token: string }> {
  const token = serializeSessionToken(session);
  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, cookieOptions(SESSION_TTL_SECONDS));
  return { setCookie: SESSION_COOKIE, token };
}

export async function destroySession(): Promise<{ setCookie: string }> {
  const jar = await cookies();
  jar.set(SESSION_COOKIE, "", cookieOptions(0));
  return { setCookie: SESSION_COOKIE };
}

export async function requireSession(): Promise<AuthSession> {
  const session = await getSession();
  if (!session) {
    throw new Error("Unauthorized");
  }
  return session;
}

export function sessionCookieHeader(token: string): string {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  return `${SESSION_COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${SESSION_TTL_SECONDS}${secure}`;
}

export function clearSessionCookieHeader(): string {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  return `${SESSION_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure}`;
}
