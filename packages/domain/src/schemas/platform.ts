import { z } from "zod";
import { localeSchema, roleSchema, subscriptionStatusSchema } from "./enums";

export const createCompanyInputSchema = z.object({
  name: z.string().min(1).max(200),
  slug: z
    .string()
    .min(2)
    .max(64)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  description: z.string().max(2000).optional().nullable(),
  defaultLocale: localeSchema.default("en"),
});
export type CreateCompanyInput = z.infer<typeof createCompanyInputSchema>;

export const updatePlatformCompanyInputSchema = z.object({
  companyId: z.string().uuid(),
  name: z.string().min(1).max(200),
  slug: z
    .string()
    .min(2)
    .max(64)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  description: z.string().max(2000).optional().nullable(),
  defaultLocale: localeSchema,
});
export type UpdatePlatformCompanyInput = z.infer<
  typeof updatePlatformCompanyInputSchema
>;

export const setCompanyActiveInputSchema = z.object({
  companyId: z.string().uuid(),
  isActive: z.boolean(),
});
export type SetCompanyActiveInput = z.infer<typeof setCompanyActiveInputSchema>;

export const setSubscriptionEndDateInputSchema = z.object({
  companyId: z.string().uuid(),
  /** Manual billing period end (paid until). */
  currentPeriodEnd: z.coerce.date(),
  /** When extending after payment, mark active + paid_monthly. */
  markPaidActive: z.boolean().default(true),
});
export type SetSubscriptionEndDateInput = z.infer<
  typeof setSubscriptionEndDateInputSchema
>;

export const suspendCompanyInputSchema = z.object({
  companyId: z.string().uuid(),
  reason: z.string().min(1).max(1000),
});
export type SuspendCompanyInput = z.infer<typeof suspendCompanyInputSchema>;

export const reactivateCompanyInputSchema = z.object({
  companyId: z.string().uuid(),
  currentPeriodEnd: z.coerce.date().optional(),
});
export type ReactivateCompanyInput = z.infer<
  typeof reactivateCompanyInputSchema
>;

export const accessDenyCompanyInputSchema = z.object({
  companyId: z.string().uuid(),
  reason: z.string().min(1).max(1000),
});
export type AccessDenyCompanyInput = z.infer<
  typeof accessDenyCompanyInputSchema
>;

export const createInvitationInputSchema = z.object({
  email: z.string().email(),
  role: roleSchema,
  companyId: z.string().uuid().nullable(),
});
export type CreateInvitationInput = z.infer<typeof createInvitationInputSchema>;

export const platformCompanyFilterSchema = z.object({
  status: subscriptionStatusSchema.or(z.literal("all")).default("all"),
  query: z.string().max(200).optional(),
});
export type PlatformCompanyFilter = z.infer<typeof platformCompanyFilterSchema>;
