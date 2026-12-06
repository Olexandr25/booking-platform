import { NextResponse } from "next/server";

/**
 * POST { token, password } — redeem invite/magic link, hash password, create session.
 */
export async function POST() {
  return NextResponse.json(
    {
      ok: false,
      error: "auth.set_password_not_implemented",
      hint: "Wire redeemToken + hashPassword + createSession",
    },
    { status: 501 },
  );
}
