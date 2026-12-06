import { createHash, randomBytes } from "node:crypto";

export function createInviteToken(): string {
  return randomBytes(32).toString("base64url");
}

export function createMagicLinkToken(): string {
  return randomBytes(32).toString("base64url");
}

export async function hashToken(token: string): Promise<string> {
  return createHash("sha256").update(token).digest("hex");
}

export type RedeemResult =
  | {
      ok: true;
      purpose: "invite" | "magic_link";
      email: string;
      userId: string | null;
      invitationId: string | null;
      magicLinkId: string | null;
      role: string | null;
      companyId: string | null;
    }
  | { ok: false; reason: "invalid" | "expired" | "consumed" };
