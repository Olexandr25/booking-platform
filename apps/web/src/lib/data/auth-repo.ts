import { createDb } from "@booking/db";
import {
  invitations,
  magicLinkTokens,
  memberships,
  users,
} from "@booking/db/schema";
import type {
  CreateInvitationInput,
  MagicLinkInput,
  RegisterInput,
  SetPasswordInput,
  SignInInput,
} from "@booking/domain";
import type { Role } from "@booking/domain";
import { and, eq, isNull } from "drizzle-orm";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import {
  createInviteToken,
  createMagicLinkToken,
  hashToken,
  type RedeemResult,
} from "@/lib/auth/tokens";
import type { AuthSession } from "@/lib/auth/types";
import type {
  MagicLinkRecord,
  MembershipRecord,
  UserRecord,
} from "./auth-types";
import {
  DEMO_AUTH,
  ensureDemoAuthSeeded,
  getMemoryRegistry,
} from "./memory-store";
import { isMemoryMockMode } from "./mode";
import { enqueueEmail } from "./email-outbox";
import type { InvitationRecord } from "./types";

function newId(): string {
  return crypto.randomUUID();
}

function nowIso(): string {
  return new Date().toISOString();
}

function addDaysIso(days: number, from = new Date()): string {
  const d = new Date(from);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString();
}

function addHoursIso(hours: number, from = new Date()): string {
  const d = new Date(from);
  d.setUTCHours(d.getUTCHours() + hours);
  return d.toISOString();
}

function appOrigin(): string {
  return (
    process.env.NEXT_PUBLIC_APP_URL ||
    process.env.AUTH_URL ||
    "http://localhost:3000"
  ).replace(/\/$/, "");
}

function toSession(
  user: UserRecord,
  membershipsForUser: MembershipRecord[],
): AuthSession {
  const roles = membershipsForUser.map((m) => m.role);
  const companyMembership = membershipsForUser.find((m) => m.companyId);
  return {
    userId: user.id,
    email: user.email,
    roles: roles.length > 0 ? roles : (["client"] as Role[]),
    companyId: companyMembership?.companyId ?? null,
  };
}

async function listMembershipsForUser(
  userId: string,
): Promise<MembershipRecord[]> {
  if (isMemoryMockMode()) {
    return getMemoryRegistry().memberships.filter((m) => m.userId === userId);
  }

  const db = createDb();
  const rows = await db
    .select()
    .from(memberships)
    .where(eq(memberships.userId, userId));
  return rows.map((row) => ({
    id: row.id,
    userId: row.userId,
    companyId: row.companyId,
    role: row.role,
    createdAt: row.createdAt.toISOString(),
  }));
}

async function findUserByEmail(email: string): Promise<UserRecord | null> {
  const normalized = email.toLowerCase();
  if (isMemoryMockMode()) {
    await ensureDemoAuthSeeded(hashPassword);
    return (
      getMemoryRegistry().users.find((u) => u.email === normalized) ?? null
    );
  }

  const db = createDb();
  const [row] = await db
    .select()
    .from(users)
    .where(eq(users.email, normalized))
    .limit(1);
  if (!row) return null;
  return {
    id: row.id,
    email: row.email,
    name: row.name,
    passwordHash: row.passwordHash,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

async function findUserById(userId: string): Promise<UserRecord | null> {
  if (isMemoryMockMode()) {
    await ensureDemoAuthSeeded(hashPassword);
    return getMemoryRegistry().users.find((u) => u.id === userId) ?? null;
  }

  const db = createDb();
  const [row] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  if (!row) return null;
  return {
    id: row.id,
    email: row.email,
    name: row.name,
    passwordHash: row.passwordHash,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export async function registerUser(
  input: RegisterInput,
): Promise<{ session: AuthSession }> {
  const email = input.email.toLowerCase();
  const existing = await findUserByEmail(email);
  if (existing) {
    throw new Error("Email already registered");
  }

  const passwordHash = await hashPassword(input.password);
  const user: UserRecord = {
    id: newId(),
    email,
    name: input.name ?? null,
    passwordHash,
    createdAt: nowIso(),
    updatedAt: nowIso(),
  };

  if (isMemoryMockMode()) {
    await ensureDemoAuthSeeded(hashPassword);
    getMemoryRegistry().users.push(user);
  } else {
    const db = createDb();
    await db.insert(users).values({
      id: user.id,
      email: user.email,
      name: user.name,
      passwordHash: user.passwordHash,
    });
  }

  if (input.companyName && input.companySlug) {
    const { onboardOwnerCompany } = await import("./company-repo");
    await onboardOwnerCompany(user.id, {
      name: input.companyName,
      slug: input.companySlug,
      description: input.companyDescription ?? null,
      defaultLocale: input.companyLocale ?? "en",
    });
  }

  const membershipsForUser = await listMembershipsForUser(user.id);
  return { session: toSession(user, membershipsForUser) };
}

export async function signInUser(
  input: SignInInput,
): Promise<{ session: AuthSession }> {
  if (isMemoryMockMode()) {
    await ensureDemoAuthSeeded(hashPassword);
  }

  const user = await findUserByEmail(input.email);
  if (!user?.passwordHash) {
    throw new Error("Invalid email or password");
  }

  const ok = await verifyPassword(input.password, user.passwordHash);
  if (!ok) {
    throw new Error("Invalid email or password");
  }

  const membershipsForUser = await listMembershipsForUser(user.id);
  return { session: toSession(user, membershipsForUser) };
}

export async function requestMagicLink(
  input: MagicLinkInput,
): Promise<{ queued: boolean; setPasswordPath: string | null }> {
  if (isMemoryMockMode()) {
    await ensureDemoAuthSeeded(hashPassword);
  }

  const user = await findUserByEmail(input.email);
  // Always return ok-ish to avoid email enumeration; only queue if user exists.
  if (!user) {
    return { queued: false, setPasswordPath: null };
  }

  const token = createMagicLinkToken();
  const tokenHash = await hashToken(token);
  const expiresAt = addHoursIso(2);
  const record: MagicLinkRecord = {
    id: newId(),
    userId: user.id,
    tokenHash,
    expiresAt,
    consumedAt: null,
    createdAt: nowIso(),
  };

  if (isMemoryMockMode()) {
    getMemoryRegistry().magicLinks.push(record);
  } else {
    const db = createDb();
    await db.insert(magicLinkTokens).values({
      id: record.id,
      userId: record.userId,
      tokenHash: record.tokenHash,
      expiresAt: new Date(record.expiresAt),
    });
  }

  const setPasswordPath = `/auth/set-password?token=${encodeURIComponent(token)}`;
  await enqueueEmail({
    type: "invite.set_password",
    toEmail: user.email,
    payload: {
      purpose: "magic_link",
      setPasswordUrl: `${appOrigin()}${setPasswordPath}`,
      userId: user.id,
    },
  });

  return { queued: true, setPasswordPath };
}

export async function redeemAuthToken(token: string): Promise<RedeemResult> {
  if (isMemoryMockMode()) {
    await ensureDemoAuthSeeded(hashPassword);
  }

  const tokenHash = await hashToken(token);
  const now = Date.now();

  if (isMemoryMockMode()) {
    const registry = getMemoryRegistry();
    const invite = registry.invitations.find((i) => i.tokenHash === tokenHash);
    if (invite) {
      if (invite.acceptedAt) return { ok: false, reason: "consumed" };
      if (new Date(invite.expiresAt).getTime() < now) {
        return { ok: false, reason: "expired" };
      }
      return {
        ok: true,
        purpose: "invite",
        email: invite.email,
        userId: null,
        invitationId: invite.id,
        magicLinkId: null,
        role: invite.role,
        companyId: invite.companyId,
      };
    }

    const magic = registry.magicLinks.find((m) => m.tokenHash === tokenHash);
    if (magic) {
      if (magic.consumedAt) return { ok: false, reason: "consumed" };
      if (new Date(magic.expiresAt).getTime() < now) {
        return { ok: false, reason: "expired" };
      }
      const user = await findUserById(magic.userId);
      if (!user) return { ok: false, reason: "invalid" };
      return {
        ok: true,
        purpose: "magic_link",
        email: user.email,
        userId: user.id,
        invitationId: null,
        magicLinkId: magic.id,
        role: null,
        companyId: null,
      };
    }

    return { ok: false, reason: "invalid" };
  }

  const db = createDb();
  const [invite] = await db
    .select()
    .from(invitations)
    .where(eq(invitations.tokenHash, tokenHash))
    .limit(1);

  if (invite) {
    if (invite.acceptedAt) return { ok: false, reason: "consumed" };
    if (invite.expiresAt.getTime() < now) return { ok: false, reason: "expired" };
    return {
      ok: true,
      purpose: "invite",
      email: invite.email,
      userId: null,
      invitationId: invite.id,
      magicLinkId: null,
      role: invite.role,
      companyId: invite.companyId,
    };
  }

  const [magic] = await db
    .select()
    .from(magicLinkTokens)
    .where(eq(magicLinkTokens.tokenHash, tokenHash))
    .limit(1);

  if (magic) {
    if (magic.consumedAt) return { ok: false, reason: "consumed" };
    if (magic.expiresAt.getTime() < now) return { ok: false, reason: "expired" };
    const user = await findUserById(magic.userId);
    if (!user) return { ok: false, reason: "invalid" };
    return {
      ok: true,
      purpose: "magic_link",
      email: user.email,
      userId: user.id,
      invitationId: null,
      magicLinkId: magic.id,
      role: null,
      companyId: null,
    };
  }

  return { ok: false, reason: "invalid" };
}

export async function setPasswordFromToken(
  input: SetPasswordInput,
): Promise<{ session: AuthSession }> {
  const redeemed = await redeemAuthToken(input.token);
  if (!redeemed.ok) {
    throw new Error(`Token ${redeemed.reason}`);
  }

  const passwordHash = await hashPassword(input.password);
  const now = nowIso();
  let user: UserRecord;

  if (redeemed.purpose === "magic_link") {
    if (!redeemed.userId || !redeemed.magicLinkId) {
      throw new Error("Token invalid");
    }
    const existing = await findUserById(redeemed.userId);
    if (!existing) throw new Error("User not found");

    user = { ...existing, passwordHash, updatedAt: now };

    if (isMemoryMockMode()) {
      const registry = getMemoryRegistry();
      const idx = registry.users.findIndex((u) => u.id === user.id);
      if (idx >= 0) registry.users[idx] = user;
      const magic = registry.magicLinks.find((m) => m.id === redeemed.magicLinkId);
      if (magic) magic.consumedAt = now;
    } else {
      const db = createDb();
      await db
        .update(users)
        .set({ passwordHash, updatedAt: new Date() })
        .where(eq(users.id, user.id));
      await db
        .update(magicLinkTokens)
        .set({ consumedAt: new Date() })
        .where(eq(magicLinkTokens.id, redeemed.magicLinkId));
    }
  } else {
    // Invite: create or update user, attach membership, mark invite accepted.
    const existing = await findUserByEmail(redeemed.email);
    if (existing) {
      user = { ...existing, passwordHash, updatedAt: now };
      if (isMemoryMockMode()) {
        const registry = getMemoryRegistry();
        const idx = registry.users.findIndex((u) => u.id === user.id);
        if (idx >= 0) registry.users[idx] = user;
      } else {
        const db = createDb();
        await db
          .update(users)
          .set({ passwordHash, updatedAt: new Date() })
          .where(eq(users.id, user.id));
      }
    } else {
      user = {
        id: newId(),
        email: redeemed.email.toLowerCase(),
        name: null,
        passwordHash,
        createdAt: now,
        updatedAt: now,
      };
      if (isMemoryMockMode()) {
        getMemoryRegistry().users.push(user);
      } else {
        const db = createDb();
        await db.insert(users).values({
          id: user.id,
          email: user.email,
          passwordHash: user.passwordHash,
        });
      }
    }

    if (redeemed.role) {
      const membership: MembershipRecord = {
        id: newId(),
        userId: user.id,
        companyId: redeemed.companyId,
        role: redeemed.role as Role,
        createdAt: now,
      };

      if (isMemoryMockMode()) {
        const registry = getMemoryRegistry();
        const already = registry.memberships.some(
          (m) =>
            m.userId === membership.userId &&
            m.companyId === membership.companyId &&
            m.role === membership.role,
        );
        if (!already) registry.memberships.push(membership);
        const invite = registry.invitations.find(
          (i) => i.id === redeemed.invitationId,
        );
        if (invite) invite.acceptedAt = now;
      } else {
        const db = createDb();
        const existingMembership = await db
          .select()
          .from(memberships)
          .where(
            and(
              eq(memberships.userId, membership.userId),
              membership.companyId
                ? eq(memberships.companyId, membership.companyId)
                : isNull(memberships.companyId),
              eq(memberships.role, membership.role),
            ),
          )
          .limit(1);
        if (existingMembership.length === 0) {
          await db.insert(memberships).values({
            id: membership.id,
            userId: membership.userId,
            companyId: membership.companyId,
            role: membership.role,
          });
        }
        if (redeemed.invitationId) {
          await db
            .update(invitations)
            .set({ acceptedAt: new Date() })
            .where(eq(invitations.id, redeemed.invitationId));
        }
      }
    }
  }

  const membershipsForUser = await listMembershipsForUser(user.id);
  return { session: toSession(user, membershipsForUser) };
}

export async function createInvitationWithToken(
  input: CreateInvitationInput,
): Promise<{ invitation: InvitationRecord; rawToken: string }> {
  const platformRoles = new Set(["platform_owner", "platform_admin"]);
  if (!platformRoles.has(input.role) && !input.companyId) {
    throw new Error("companyId is required for company-scoped roles");
  }
  if (platformRoles.has(input.role) && input.companyId) {
    throw new Error("Platform roles must not include companyId");
  }

  const rawToken = createInviteToken();
  const tokenHash = await hashToken(rawToken);
  const invitation: InvitationRecord = {
    id: newId(),
    email: input.email.toLowerCase(),
    role: input.role,
    companyId: input.companyId,
    tokenHash,
    expiresAt: addDaysIso(7),
    acceptedAt: null,
    createdAt: nowIso(),
  };

  if (isMemoryMockMode()) {
    getMemoryRegistry().invitations.push(invitation);
  } else {
    const db = createDb();
    await db.insert(invitations).values({
      id: invitation.id,
      email: invitation.email,
      role: invitation.role,
      companyId: invitation.companyId,
      tokenHash: invitation.tokenHash,
      expiresAt: new Date(invitation.expiresAt),
    });
  }

  const setPasswordPath = `/auth/set-password?token=${encodeURIComponent(rawToken)}`;
  await enqueueEmail({
    type: "invite.set_password",
    toEmail: invitation.email,
    payload: {
      purpose: "invite",
      role: invitation.role,
      companyId: invitation.companyId,
      setPasswordUrl: `${appOrigin()}${setPasswordPath}`,
    },
  });

  return { invitation, rawToken };
}

export async function getSessionSnapshot(
  session: AuthSession,
): Promise<AuthSession | null> {
  const user = await findUserById(session.userId);
  if (!user) return null;
  const membershipsForUser = await listMembershipsForUser(user.id);
  return toSession(user, membershipsForUser);
}

export function demoAuthHints(): {
  platformEmail: string;
  companyOwnerEmail: string;
  password: string;
} {
  return {
    platformEmail: DEMO_AUTH.platformEmail,
    companyOwnerEmail: DEMO_AUTH.companyOwnerEmail,
    password: DEMO_AUTH.passwordPlain,
  };
}
