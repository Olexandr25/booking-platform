import { createInvitationInputSchema } from "@booking/domain";
import { ZodError } from "zod";
import { fromZodError, jsonError, jsonOk, readJson } from "@/lib/api/http";
import {
  createInvitation,
  listInvitations,
} from "@/lib/data/platform-repo";

/**
 * Invite stub: creates invitation rows (token stub).
 * Accept → set-password flow remains in auth stubs.
 */
export async function GET() {
  const invitations = await listInvitations();
  return jsonOk({ ok: true, invitations });
}

export async function POST(request: Request) {
  try {
    const body = await readJson<unknown>(request);
    const input = createInvitationInputSchema.parse(body);
    const invitation = await createInvitation(input);
    return jsonOk(
      {
        ok: true,
        invitation,
        setPasswordPath: `/auth/set-password?token=${encodeURIComponent(invitation.tokenHash)}`,
        note: "Stub only — email send + token redeem not wired yet.",
      },
      { status: 201 },
    );
  } catch (error) {
    if (error instanceof ZodError) return fromZodError(error);
    return jsonError("invitation_create_failed", (error as Error).message, 400);
  }
}
