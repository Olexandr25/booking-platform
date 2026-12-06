import { NextResponse } from "next/server";

/**
 * POST { email, password } → session cookie.
 * Scaffold stub — no business logic yet.
 */
export async function POST() {
  return NextResponse.json(
    {
      ok: false,
      error: "auth.sign_in_not_implemented",
      hint: "Wire verifyPassword + createSession in src/lib/auth",
    },
    { status: 501 },
  );
}
