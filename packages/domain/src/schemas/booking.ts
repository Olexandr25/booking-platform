import { z } from "zod";
import { bookingStatusSchema } from "./enums";

export const clientContactSchema = z.object({
  phone: z.string().min(5).max(32),
  email: z.string().email(),
  name: z.string().min(1).max(200).optional(),
});
export type ClientContact = z.infer<typeof clientContactSchema>;

export const bookingItemSchema = z.object({
  id: z.string().uuid(),
  bookingId: z.string().uuid(),
  serviceId: z.string().uuid(),
  durationMinutes: z.number().int().positive(),
  sortOrder: z.number().int().nonnegative(),
});
export type BookingItem = z.infer<typeof bookingItemSchema>;

export const bookingSchema = z.object({
  id: z.string().uuid(),
  companyId: z.string().uuid(),
  locationId: z.string().uuid(),
  staffId: z.string().uuid().nullable(),
  clientUserId: z.string().uuid().nullable(),
  contact: clientContactSchema,
  status: bookingStatusSchema,
  startsAt: z.coerce.date(),
  endsAt: z.coerce.date(),
  idempotencyKey: z.string().min(8).max(128).optional(),
  cancelTokenHash: z.string().nullable(),
  createdAt: z.coerce.date(),
  updatedAt: z.coerce.date(),
});
export type Booking = z.infer<typeof bookingSchema>;

/** Guest booking create payload stub (phone AND email required). */
export const createBookingInputSchema = z.object({
  companySlug: z.string().min(2),
  serviceIds: z.array(z.string().uuid()).min(1),
  staffId: z.string().uuid().nullable(),
  startsAt: z.coerce.date(),
  contact: clientContactSchema,
  consentVersion: z.string().min(1),
  consentAccepted: z.literal(true),
  idempotencyKey: z.string().min(8).max(128),
});
export type CreateBookingInput = z.infer<typeof createBookingInputSchema>;
