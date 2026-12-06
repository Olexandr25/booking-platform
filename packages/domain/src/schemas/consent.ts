import { z } from "zod";

export const consentTextSchema = z.object({
  id: z.string().uuid(),
  companyId: z.string().uuid(),
  version: z.string().min(1).max(64),
  body: z.string().min(1),
  locale: z.string().min(2).max(5),
  publishedAt: z.coerce.date(),
});
export type ConsentText = z.infer<typeof consentTextSchema>;

export const consentSnapshotSchema = z.object({
  id: z.string().uuid(),
  bookingId: z.string().uuid(),
  consentTextId: z.string().uuid(),
  version: z.string().min(1),
  bodySnapshot: z.string().min(1),
  acceptedAt: z.coerce.date(),
  contactEmail: z.string().email(),
  contactPhone: z.string().min(5).max(32),
});
export type ConsentSnapshot = z.infer<typeof consentSnapshotSchema>;
