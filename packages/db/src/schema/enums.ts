import { pgEnum } from "drizzle-orm/pg-core";

export const roleEnum = pgEnum("role", [
  "platform_owner",
  "platform_admin",
  "company_owner",
  "company_admin",
  "staff",
  "client",
]);

export const subscriptionPlanEnum = pgEnum("subscription_plan", [
  "trial",
  "paid_monthly",
]);

export const subscriptionStatusEnum = pgEnum("subscription_status", [
  "trial",
  "active",
  "suspended",
  "access_denied",
]);

export const bookingStatusEnum = pgEnum("booking_status", [
  "pending",
  "confirmed",
  "completed",
  "cancelled",
  "no_show",
]);

export const localeEnum = pgEnum("locale", [
  "en",
  "uk",
  "de",
  "es",
  "fr",
  "nl",
]);
