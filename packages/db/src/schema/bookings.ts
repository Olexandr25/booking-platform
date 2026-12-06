import {
  index,
  integer,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { companies, locations } from "./companies";
import { bookingStatusEnum } from "./enums";
import { services } from "./services";
import { staff } from "./staff";
import { users } from "./users";

export const bookings = pgTable(
  "bookings",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    companyId: uuid("company_id")
      .notNull()
      .references(() => companies.id, { onDelete: "cascade" }),
    locationId: uuid("location_id")
      .notNull()
      .references(() => locations.id, { onDelete: "cascade" }),
    staffId: uuid("staff_id").references(() => staff.id, {
      onDelete: "set null",
    }),
    clientUserId: uuid("client_user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    contactPhone: text("contact_phone").notNull(),
    contactEmail: text("contact_email").notNull(),
    contactName: text("contact_name"),
    status: bookingStatusEnum("status").notNull().default("pending"),
    startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
    endsAt: timestamp("ends_at", { withTimezone: true }).notNull(),
    idempotencyKey: text("idempotency_key"),
    cancelTokenHash: text("cancel_token_hash"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("bookings_company_idx").on(t.companyId),
    index("bookings_location_idx").on(t.locationId),
    index("bookings_staff_starts_idx").on(t.staffId, t.startsAt),
    uniqueIndex("bookings_company_idempotency_uidx").on(
      t.companyId,
      t.idempotencyKey,
    ),
  ],
);

/** Multi-service: one booking has ordered items with durations. */
export const bookingItems = pgTable(
  "booking_items",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    bookingId: uuid("booking_id")
      .notNull()
      .references(() => bookings.id, { onDelete: "cascade" }),
    serviceId: uuid("service_id")
      .notNull()
      .references(() => services.id, { onDelete: "restrict" }),
    durationMinutes: integer("duration_minutes").notNull(),
    sortOrder: integer("sort_order").notNull().default(0),
  },
  (t) => [index("booking_items_booking_idx").on(t.bookingId)],
);
