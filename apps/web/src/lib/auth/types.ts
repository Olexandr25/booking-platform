import type { Role } from "@booking/domain";

export type AuthSession = {
  userId: string;
  email: string;
  roles: Role[];
  companyId: string | null;
};

export type AuthMethod = "password" | "invite" | "magic_link";
