/**
 * Invite + magic-link token stubs.
 * Flow (locked): link → set/update password → password session.
 */

export function createInviteToken(): string {
  throw new Error("createInviteToken stub: generate secure token before use");
}

export function createMagicLinkToken(): string {
  throw new Error(
    "createMagicLinkToken stub: generate secure token before use",
  );
}

export async function hashToken(_token: string): Promise<string> {
  throw new Error("hashToken stub: wire SHA-256 (or similar) before use");
}

export type RedeemResult =
  | { ok: true; userId: string; purpose: "invite" | "magic_link" }
  | { ok: false; reason: "invalid" | "expired" | "consumed" };

export async function redeemToken(_token: string): Promise<RedeemResult> {
  throw new Error("redeemToken stub: look up invitation/magic_link_tokens");
}
