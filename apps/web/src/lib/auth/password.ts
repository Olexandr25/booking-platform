/**
 * Auth stubs — replace with real hashing (e.g. argon2 / scrypt) before production.
 * Intentionally no crypto implementation yet (scaffold only).
 */

export async function hashPassword(_password: string): Promise<string> {
  throw new Error("hashPassword stub: wire real password hashing before use");
}

export async function verifyPassword(
  _password: string,
  _passwordHash: string,
): Promise<boolean> {
  throw new Error("verifyPassword stub: wire real password verify before use");
}
