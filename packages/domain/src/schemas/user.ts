import { z } from "zod";
import { roleSchema } from "./enums";

export const userSchema = z.object({
  id: z.string().uuid(),
  email: z.string().email(),
  name: z.string().min(1).max(200).optional(),
  passwordHash: z.string().optional(),
  createdAt: z.coerce.date(),
  updatedAt: z.coerce.date(),
});
export type User = z.infer<typeof userSchema>;

export const membershipSchema = z.object({
  id: z.string().uuid(),
  userId: z.string().uuid(),
  companyId: z.string().uuid().nullable(),
  role: roleSchema,
  createdAt: z.coerce.date(),
});
export type Membership = z.infer<typeof membershipSchema>;

export const invitationSchema = z.object({
  id: z.string().uuid(),
  email: z.string().email(),
  role: roleSchema,
  companyId: z.string().uuid().nullable(),
  tokenHash: z.string(),
  expiresAt: z.coerce.date(),
  acceptedAt: z.coerce.date().nullable(),
  createdAt: z.coerce.date(),
});
export type Invitation = z.infer<typeof invitationSchema>;
