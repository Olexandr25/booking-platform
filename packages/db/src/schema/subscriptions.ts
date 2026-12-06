import {
  index,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { companies } from "./companies";
import { subscriptionPlanEnum, subscriptionStatusEnum } from "./enums";

/**
 * 1:1 with Company. Trial = 18 days from create.
 * After end date → suspended: block NEW bookings only; keep future bookings.
 */
export const subscriptions = pgTable(
  "subscriptions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    companyId: uuid("company_id")
      .notNull()
      .references(() => companies.id, { onDelete: "cascade" }),
    plan: subscriptionPlanEnum("plan").notNull().default("trial"),
    status: subscriptionStatusEnum("status").notNull().default("trial"),
    trialEndsAt: timestamp("trial_ends_at", { withTimezone: true }),
    currentPeriodEnd: timestamp("current_period_end", { withTimezone: true }),
    suspendReason: text("suspend_reason"),
    accessDeniedReason: text("access_denied_reason"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    uniqueIndex("subscriptions_company_uidx").on(t.companyId),
    index("subscriptions_status_end_idx").on(t.status, t.currentPeriodEnd),
  ],
);
