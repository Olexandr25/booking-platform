import { z } from "zod";

export const serviceCategorySchema = z.object({
  id: z.string().uuid(),
  companyId: z.string().uuid(),
  locationId: z.string().uuid(),
  name: z.string().min(1).max(200),
  sortOrder: z.number().int().nonnegative().default(0),
});
export type ServiceCategory = z.infer<typeof serviceCategorySchema>;

export const serviceSchema = z.object({
  id: z.string().uuid(),
  companyId: z.string().uuid(),
  locationId: z.string().uuid(),
  categoryId: z.string().uuid().nullable(),
  name: z.string().min(1).max(200),
  durationMinutes: z.number().int().positive(),
  /** Display-only; no online payment in v1 */
  priceCents: z.number().int().nonnegative().nullable(),
  currency: z.string().length(3).default("EUR"),
  isActive: z.boolean().default(true),
});
export type Service = z.infer<typeof serviceSchema>;
