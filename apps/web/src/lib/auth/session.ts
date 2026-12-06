import type { AuthSession } from "./types";

/**
 * Cookie session stubs (HTTP-only secure cookies on single origin).
 * Scaffold only — no real session store yet.
 */

export async function getSession(): Promise<AuthSession | null> {
  return null;
}

export async function createSession(
  _session: AuthSession,
): Promise<{ setCookie: string }> {
  throw new Error("createSession stub: issue HTTP-only session cookie");
}

export async function destroySession(): Promise<{ setCookie: string }> {
  throw new Error("destroySession stub: clear session cookie");
}

export async function requireSession(): Promise<AuthSession> {
  const session = await getSession();
  if (!session) {
    throw new Error("Unauthorized");
  }
  return session;
}
