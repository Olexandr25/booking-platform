import { z } from "zod";
import { localeSchema } from "./enums";

export const updateCompanyProfileInputSchema = z.object({
  name: z.string().min(1).max(200),
  slug: z
    .string()
    .min(2)
    .max(64)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  description: z.string().max(2000).optional().nullable(),
  defaultLocale: localeSchema,
});
export type UpdateCompanyProfileInput = z.infer<
  typeof updateCompanyProfileInputSchema
>;

export const onboardCompanyInputSchema = z.object({
  name: z.string().min(1).max(200),
  slug: z
    .string()
    .min(2)
    .max(64)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  description: z.string().max(2000).optional().nullable(),
  defaultLocale: localeSchema,
});
export type OnboardCompanyInput = z.infer<typeof onboardCompanyInputSchema>;

export const updateActiveLocationInputSchema = z.object({
  name: z.string().min(1).max(200),
  address: z.string().max(500).optional().nullable(),
  timezone: z.string().min(1).max(64),
});
export type UpdateActiveLocationInput = z.infer<
  typeof updateActiveLocationInputSchema
>;

/** Create or update a company location (not necessarily the active one). */
export const upsertLocationInputSchema = z.object({
  id: z.string().uuid().optional(),
  name: z.string().min(1).max(200),
  address: z.string().max(500).optional().nullable(),
  timezone: z.string().min(1).max(64),
  /** When true on create/update, make this the sole active location. */
  makeActive: z.boolean().optional().default(false),
});
export type UpsertLocationInput = z.infer<typeof upsertLocationInputSchema>;

export const activateLocationInputSchema = z.object({
  id: z.string().uuid(),
});
export type ActivateLocationInput = z.infer<typeof activateLocationInputSchema>;

export const upsertCategoryInputSchema = z.object({
  id: z.string().uuid().optional(),
  name: z.string().min(1).max(200),
  sortOrder: z.number().int().nonnegative().default(0),
});
export type UpsertCategoryInput = z.infer<typeof upsertCategoryInputSchema>;

export const upsertServiceInputSchema = z.object({
  id: z.string().uuid().optional(),
  categoryId: z.string().uuid().nullable().optional(),
  name: z.string().min(1).max(200),
  description: z.string().max(2000).optional().nullable(),
  durationMinutes: z.number().int().positive().max(24 * 60),
  priceCents: z.number().int().nonnegative().nullable().optional(),
  currency: z.string().length(3).default("EUR"),
  isActive: z.boolean().default(true),
});
export type UpsertServiceInput = z.infer<typeof upsertServiceInputSchema>;

export const upsertStaffInputSchema = z.object({
  id: z.string().uuid().optional(),
  displayName: z.string().min(1).max(200),
  photoUrl: z.string().max(2000).optional().nullable(),
  isActive: z.boolean().default(true),
  serviceIds: z.array(z.string().uuid()).default([]),
});
export type UpsertStaffInput = z.infer<typeof upsertStaffInputSchema>;

export const availabilityRuleInputSchema = z.object({
  id: z.string().uuid().optional(),
  staffId: z.string().uuid(),
  weekday: z.number().int().min(0).max(6),
  startTime: z.string().regex(/^\d{2}:\d{2}$/),
  endTime: z.string().regex(/^\d{2}:\d{2}$/),
});
export type AvailabilityRuleInput = z.infer<typeof availabilityRuleInputSchema>;

export const availabilityBlockoutInputSchema = z.object({
  id: z.string().uuid().optional(),
  staffId: z.string().uuid(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  isClosed: z.boolean().default(true),
  startTime: z
    .string()
    .regex(/^\d{2}:\d{2}$/)
    .nullable()
    .optional(),
  endTime: z
    .string()
    .regex(/^\d{2}:\d{2}$/)
    .nullable()
    .optional(),
});
export type AvailabilityBlockoutInput = z.infer<
  typeof availabilityBlockoutInputSchema
>;

export const replaceAvailabilityInputSchema = z.object({
  rules: z.array(availabilityRuleInputSchema),
  blockouts: z.array(availabilityBlockoutInputSchema),
});
export type ReplaceAvailabilityInput = z.infer<
  typeof replaceAvailabilityInputSchema
>;
