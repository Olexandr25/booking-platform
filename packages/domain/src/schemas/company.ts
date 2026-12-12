import { z } from "zod";
import { localeSchema } from "./enums";

export const companySchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(1).max(200),
  slug: z
    .string()
    .min(2)
    .max(64)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  description: z.string().max(2000).nullable().optional(),
  defaultLocale: localeSchema.default("en"),
  /** Soft deactivate flag — inactive companies cannot take new bookings. */
  isActive: z.boolean().default(true),
  createdAt: z.coerce.date(),
  updatedAt: z.coerce.date(),
});
export type Company = z.infer<typeof companySchema>;

export const locationSchema = z.object({
  id: z.string().uuid(),
  companyId: z.string().uuid(),
  name: z.string().min(1).max(200),
  address: z.string().min(1).max(500).optional(),
  timezone: z.string().min(1).default("Europe/Kyiv"),
  isActive: z.boolean().default(false),
  createdAt: z.coerce.date(),
  updatedAt: z.coerce.date(),
});
export type Location = z.infer<typeof locationSchema>;
