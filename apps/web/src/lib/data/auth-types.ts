import type { Role } from "@booking/domain";

export type UserRecord = {
  id: string;
  email: string;
  name: string | null;
  passwordHash: string | null;
  createdAt: string;
  updatedAt: string;
};

export type MembershipRecord = {
  id: string;
  userId: string;
  companyId: string | null;
  role: Role;
  createdAt: string;
};

export type MagicLinkRecord = {
  id: string;
  userId: string;
  tokenHash: string;
  expiresAt: string;
  consumedAt: string | null;
  createdAt: string;
};
