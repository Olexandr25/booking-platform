import { NextResponse } from "next/server";

/**
 * POST { email } → enqueue magic link email (set/update password flow).
 * Scaffold stub — uses Resend + outbox when implemented.
 */
export async function POST() {
  return NextResponse.json(
    {
      ok: false,
      error: "auth.magic_link_not_implemented",
      hint: "Wire createMagicLinkToken + email outbox + RESEND_API_KEY",
    },
    { status: 501 },
  );
}
