import { z } from "zod";

export const localeSchema = z.enum(["en", "uk", "de", "es", "fr", "nl"]);
export type Locale = z.infer<typeof localeSchema>;

export const roleSchema = z.enum([
  "platform_owner",
  "platform_admin",
  "company_owner",
  "company_admin",
  "staff",
  "client",
]);
export type Role = z.infer<typeof roleSchema>;

export const subscriptionPlanSchema = z.enum(["trial", "paid_monthly"]);
export type SubscriptionPlan = z.infer<typeof subscriptionPlanSchema>;

export const subscriptionStatusSchema = z.enum([
  "trial",
  "active",
  "suspended",
  "access_denied",
]);
export type SubscriptionStatus = z.infer<typeof subscriptionStatusSchema>;

export const bookingStatusSchema = z.enum([
  "pending",
  "confirmed",
  "completed",
  "cancelled",
  "no_show",
]);
export type BookingStatus = z.infer<typeof bookingStatusSchema>;
