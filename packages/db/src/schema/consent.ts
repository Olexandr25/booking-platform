import {
  index,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { bookings } from "./bookings";
import { companies } from "./companies";

export const consentTexts = pgTable(
  "consent_texts",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    companyId: uuid("company_id")
      .notNull()
      .references(() => companies.id, { onDelete: "cascade" }),
    version: text("version").notNull(),
    body: text("body").notNull(),
    locale: text("locale").notNull().default("en"),
    publishedAt: timestamp("published_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    uniqueIndex("consent_texts_company_version_locale_uidx").on(
      t.companyId,
      t.version,
      t.locale,
    ),
    index("consent_texts_company_idx").on(t.companyId),
  ],
);

/** Immutable snapshot captured at booking confirm (GDPR). */
export const consentSnapshots = pgTable(
  "consent_snapshots",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    bookingId: uuid("booking_id")
      .notNull()
      .references(() => bookings.id, { onDelete: "cascade" }),
    consentTextId: uuid("consent_text_id")
      .notNull()
      .references(() => consentTexts.id, { onDelete: "restrict" }),
    version: text("version").notNull(),
    bodySnapshot: text("body_snapshot").notNull(),
    acceptedAt: timestamp("accepted_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    contactEmail: text("contact_email").notNull(),
    contactPhone: text("contact_phone").notNull(),
  },
  (t) => [
    uniqueIndex("consent_snapshots_booking_uidx").on(t.bookingId),
    index("consent_snapshots_consent_text_idx").on(t.consentTextId),
  ],
);
