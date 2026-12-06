import {
  index,
  jsonb,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";

/**
 * Free-MVP email drain via Vercel Cron (no Redis).
 * Types: booking.confirmed | booking.reminder | booking.cancelled |
 * invite.set_password | trial.ending | subscription.suspended
 */
export const emailOutbox = pgTable(
  "email_outbox",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    type: text("type").notNull(),
    toEmail: text("to_email").notNull(),
    payload: jsonb("payload").notNull().$type<Record<string, unknown>>(),
    scheduledAt: timestamp("scheduled_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    sentAt: timestamp("sent_at", { withTimezone: true }),
    lastError: text("last_error"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [index("email_outbox_drain_idx").on(t.sentAt, t.scheduledAt)],
);
