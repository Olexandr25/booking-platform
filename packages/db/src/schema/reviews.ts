import {
  boolean,
  index,
  integer,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { bookings } from "./bookings";
import { companies } from "./companies";
import { services } from "./services";
import { staff } from "./staff";

/**
 * One review per completed booking.
 * Tied to company + optional staff/service from the booking.
 */
export const reviews = pgTable(
  "reviews",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    companyId: uuid("company_id")
      .notNull()
      .references(() => companies.id, { onDelete: "cascade" }),
    bookingId: uuid("booking_id")
      .notNull()
      .references(() => bookings.id, { onDelete: "cascade" }),
    staffId: uuid("staff_id").references(() => staff.id, {
      onDelete: "set null",
    }),
    serviceId: uuid("service_id").references(() => services.id, {
      onDelete: "set null",
    }),
    rating: integer("rating").notNull(),
    body: text("body").notNull(),
    authorName: text("author_name").notNull(),
    contactPhone: text("contact_phone"),
    contactEmail: text("contact_email"),
    /** Moderation stub — company can hide without delete. */
    isHidden: boolean("is_hidden").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    uniqueIndex("reviews_booking_uidx").on(t.bookingId),
    index("reviews_company_idx").on(t.companyId),
    index("reviews_staff_idx").on(t.staffId),
    index("reviews_service_idx").on(t.serviceId),
  ],
);
