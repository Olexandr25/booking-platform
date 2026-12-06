import { z } from "zod";
import { bookingStatusSchema } from "./enums";

export const clientContactSchema = z.object({
  phone: z.string().min(5).max(32),
  email: z.string().email(),
  name: z.string().min(1).max(200).optional(),
});
export type ClientContact = z.infer<typeof clientContactSchema>;

/** Guest booking contacts: name + phone + email required at confirm. */
export const bookingContactSchema = z.object({
  name: z.string().min(1).max(200),
  phone: z.string().min(5).max(32),
  email: z.string().email(),
});
export type BookingContact = z.infer<typeof bookingContactSchema>;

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

/** Guest booking create payload (name + phone + email + consent). */
export const createBookingInputSchema = z.object({
  companySlug: z.string().min(2),
  serviceIds: z.array(z.string().uuid()).min(1),
  /** Concrete staff for the slot; required even when UI chose "any". */
  staffId: z.string().uuid(),
  startsAt: z.coerce.date(),
  contact: bookingContactSchema,
  consentVersion: z.string().min(1),
  consentAccepted: z.literal(true),
  idempotencyKey: z.string().min(8).max(128),
});
export type CreateBookingInput = z.infer<typeof createBookingInputSchema>;

export const listSlotsQuerySchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  serviceIds: z.array(z.string().uuid()).min(1),
  staffId: z.string().uuid().nullable(),
});
export type ListSlotsQuery = z.infer<typeof listSlotsQuerySchema>;

export const slotSchema = z.object({
  startsAt: z.string().datetime(),
  endsAt: z.string().datetime(),
  staffId: z.string().uuid(),
  staffDisplayName: z.string(),
});
export type Slot = z.infer<typeof slotSchema>;

/** Company day board: filter by local date + own/all staff scope. */
export const listDayBookingsQuerySchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  scope: z.enum(["own", "all"]).default("all"),
  /** Required when scope=own and viewer has no linked staff row. */
  staffId: z.string().uuid().optional(),
});
export type ListDayBookingsQuery = z.infer<typeof listDayBookingsQuerySchema>;

export const updateBookingStatusInputSchema = z.object({
  status: z.enum(["confirmed", "completed", "cancelled", "no_show"]),
});
export type UpdateBookingStatusInput = z.infer<
  typeof updateBookingStatusInputSchema
>;

/** Client “my bookings” lookup (guest phone/email or session email). */
export const clientBookingsLookupSchema = z
  .object({
    phone: z.string().min(5).max(32).optional(),
    email: z.string().email().optional(),
  })
  .refine((v) => Boolean(v.phone || v.email), {
    message: "phone or email is required",
  });
export type ClientBookingsLookup = z.infer<typeof clientBookingsLookupSchema>;

export const clientCancelBookingInputSchema = z.object({
  bookingId: z.string().uuid(),
  phone: z.string().min(5).max(32).optional(),
  email: z.string().email().optional(),
});
export type ClientCancelBookingInput = z.infer<
  typeof clientCancelBookingInputSchema
>;
