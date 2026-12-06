import { z } from "zod";

export const reviewSchema = z.object({
  id: z.string().uuid(),
  companyId: z.string().uuid(),
  bookingId: z.string().uuid(),
  staffId: z.string().uuid().nullable(),
  serviceId: z.string().uuid().nullable(),
  rating: z.number().int().min(1).max(5),
  body: z.string().min(1).max(2000),
  authorName: z.string().min(1).max(200),
  contactPhone: z.string().min(5).max(32).nullable(),
  contactEmail: z.string().email().nullable(),
  isHidden: z.boolean(),
  createdAt: z.coerce.date(),
  updatedAt: z.coerce.date(),
});
export type Review = z.infer<typeof reviewSchema>;

/** Client creates a review after a completed booking (phone/email must match). */
export const createReviewInputSchema = z
  .object({
    bookingId: z.string().uuid(),
    rating: z.number().int().min(1).max(5),
    body: z.string().min(1).max(2000),
    phone: z.string().min(5).max(32).optional(),
    email: z.string().email().optional(),
  })
  .refine((v) => Boolean(v.phone || v.email), {
    message: "phone or email is required",
  });
export type CreateReviewInput = z.infer<typeof createReviewInputSchema>;

/** Company moderation stub: hide / unhide a review. */
export const moderateReviewInputSchema = z.object({
  isHidden: z.boolean(),
});
export type ModerateReviewInput = z.infer<typeof moderateReviewInputSchema>;
