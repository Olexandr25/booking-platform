import { createInvitationInputSchema } from "@booking/domain";
import { ZodError } from "zod";
import { fromZodError, jsonError, jsonOk, readJson } from "@/lib/api/http";
import {
  createInvitation,
  listInvitations,
} from "@/lib/data/platform-repo";
import { isMemoryMockMode } from "@/lib/data/mode";

/**
 * Creates invitation + queues invite.set_password email (Resend or log).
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
    const { rawToken, ...safeInvitation } = invitation;
    const setPasswordPath = `/auth/set-password?token=${encodeURIComponent(rawToken)}`;

    return jsonOk(
      {
        ok: true,
        invitation: safeInvitation,
        // Raw token only returned in memory-mock for local testing without inbox.
        setPasswordPath: isMemoryMockMode() ? setPasswordPath : undefined,
        note: "Invite email queued on outbox (drain via /api/jobs/drain-outbox).",
      },
      { status: 201 },
    );
  } catch (error) {
    if (error instanceof ZodError) return fromZodError(error);
    return jsonError("invitation_create_failed", (error as Error).message, 400);
  }
}
