import { z } from "zod";

export const staffSchema = z.object({
  id: z.string().uuid(),
  companyId: z.string().uuid(),
  locationId: z.string().uuid(),
  userId: z.string().uuid().nullable(),
  displayName: z.string().min(1).max(200),
  photoUrl: z.string().max(2000).nullable().optional(),
  isActive: z.boolean().default(true),
});
export type Staff = z.infer<typeof staffSchema>;

export const availabilityRuleSchema = z.object({
  id: z.string().uuid(),
  companyId: z.string().uuid(),
  locationId: z.string().uuid(),
  staffId: z.string().uuid(),
  /** 0 = Sunday … 6 = Saturday */
  weekday: z.number().int().min(0).max(6),
  startTime: z.string().regex(/^\d{2}:\d{2}$/),
  endTime: z.string().regex(/^\d{2}:\d{2}$/),
});
export type AvailabilityRule = z.infer<typeof availabilityRuleSchema>;

export const availabilityExceptionSchema = z.object({
  id: z.string().uuid(),
  companyId: z.string().uuid(),
  locationId: z.string().uuid(),
  staffId: z.string().uuid(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  isClosed: z.boolean().default(false),
  startTime: z
    .string()
    .regex(/^\d{2}:\d{2}$/)
    .nullable(),
  endTime: z
    .string()
    .regex(/^\d{2}:\d{2}$/)
    .nullable(),
});
export type AvailabilityException = z.infer<typeof availabilityExceptionSchema>;
