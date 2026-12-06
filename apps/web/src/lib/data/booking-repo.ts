import { createDb } from "@booking/db";
import {
  bookingItems,
  bookings,
  consentSnapshots,
  emailOutbox,
} from "@booking/db/schema";
import type { CreateBookingInput } from "@booking/domain";
import { and, eq } from "drizzle-orm";
import {
  computeSlots,
  eligibleStaffForServices,
  isSlotStillFree,
  totalDurationMinutes,
} from "@/lib/booking/slots";
import { getCompanyBundleBySlug } from "./company-repo";
import { getMemoryStore } from "./memory-store";
import { isMemoryMockMode } from "./mode";
import { assertCanCreateBooking } from "./subscription-gate";
import type {
  BookingRecord,
  CompanyBundle,
  SlotOffer,
} from "./types";

function newId(): string {
  return crypto.randomUUID();
}

function nowIso(): string {
  return new Date().toISOString();
}

function latestConsent(bundle: CompanyBundle) {
  return [...bundle.consentTexts].sort((a, b) =>
    b.publishedAt.localeCompare(a.publishedAt),
  )[0];
}

export async function listSlotsForCompany(input: {
  slug: string;
  dateYmd: string;
  serviceIds: string[];
  staffId: string | null;
}): Promise<
  | { ok: true; slots: SlotOffer[]; durationMinutes: number; timezone: string }
  | { ok: false; code: string; message: string; status: number }
> {
  const bundle = await getCompanyBundleBySlug(input.slug);
  if (!bundle) {
    return {
      ok: false,
      code: "company_not_found",
      message: "Booking link not found",
      status: 404,
    };
  }

  const gate = assertCanCreateBooking(bundle.subscription);
  if (!gate.allowed) {
    return {
      ok: false,
      code: gate.code,
      message: gate.message,
      status: gate.status,
    };
  }

  let durationMinutes: number;
  try {
    durationMinutes = totalDurationMinutes(bundle.services, input.serviceIds);
  } catch (error) {
    return {
      ok: false,
      code: "invalid_service",
      message: (error as Error).message,
      status: 400,
    };
  }

  const staffCandidates = eligibleStaffForServices(
    bundle.staff,
    input.serviceIds,
    input.staffId,
  );

  const slots = computeSlots({
    dateYmd: input.dateYmd,
    timezone: bundle.location.timezone,
    durationMinutes,
    staffCandidates,
    rules: bundle.rules,
    blockouts: bundle.blockouts,
    bookings: bundle.bookings,
  });

  return {
    ok: true,
    slots,
    durationMinutes,
    timezone: bundle.location.timezone,
  };
}

export type CreateBookingResult =
  | { ok: true; booking: BookingRecord; outboxId: string; reused: boolean }
  | { ok: false; code: string; message: string; status: number };

export async function createBooking(
  input: CreateBookingInput,
): Promise<CreateBookingResult> {
  const bundle = await getCompanyBundleBySlug(input.companySlug);
  if (!bundle) {
    return {
      ok: false,
      code: "company_not_found",
      message: "Booking link not found",
      status: 404,
    };
  }

  const gate = assertCanCreateBooking(bundle.subscription);
  if (!gate.allowed) {
    return {
      ok: false,
      code: gate.code,
      message: gate.message,
      status: gate.status,
    };
  }

  let durationMinutes: number;
  try {
    durationMinutes = totalDurationMinutes(bundle.services, input.serviceIds);
  } catch (error) {
    return {
      ok: false,
      code: "invalid_service",
      message: (error as Error).message,
      status: 400,
    };
  }

  const staffMember = eligibleStaffForServices(
    bundle.staff,
    input.serviceIds,
    input.staffId,
  ).find((s) => s.id === input.staffId);

  if (!staffMember) {
    return {
      ok: false,
      code: "invalid_staff",
      message: "Selected staff cannot deliver the chosen services.",
      status: 400,
    };
  }

  const startsAt = new Date(input.startsAt);
  const endsAt = new Date(startsAt.getTime() + durationMinutes * 60_000);

  const existing = bundle.bookings.find(
    (b) => b.idempotencyKey === input.idempotencyKey,
  );
  if (existing) {
    return { ok: true, booking: existing, outboxId: "", reused: true };
  }

  if (
    !isSlotStillFree({
      startsAt,
      endsAt,
      staffId: input.staffId,
      bookings: bundle.bookings,
    })
  ) {
    return {
      ok: false,
      code: "slot_unavailable",
      message: "That time was just taken. Pick another slot.",
      status: 409,
    };
  }

  // Re-validate against computed offers for the local date.
  const dateYmd = new Intl.DateTimeFormat("en-CA", {
    timeZone: bundle.location.timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(startsAt);

  const offers = computeSlots({
    dateYmd,
    timezone: bundle.location.timezone,
    durationMinutes,
    staffCandidates: [staffMember],
    rules: bundle.rules,
    blockouts: bundle.blockouts,
    bookings: bundle.bookings,
  });

  const matched = offers.some(
    (slot) =>
      slot.staffId === input.staffId &&
      slot.startsAt === startsAt.toISOString(),
  );
  if (!matched) {
    return {
      ok: false,
      code: "slot_unavailable",
      message: "Selected slot is outside staff availability.",
      status: 409,
    };
  }

  if (!input.consentAccepted) {
    return {
      ok: false,
      code: "consent_required",
      message: "Consent is required to book.",
      status: 400,
    };
  }

  const consent =
    bundle.consentTexts.find((c) => c.version === input.consentVersion) ??
    latestConsent(bundle);

  if (!consent) {
    return {
      ok: false,
      code: "consent_missing",
      message: "No consent text configured for this company.",
      status: 400,
    };
  }

  const bookingId = newId();
  const now = nowIso();
  const items = input.serviceIds.map((serviceId, index) => {
    const service = bundle.services.find((s) => s.id === serviceId)!;
    return {
      id: newId(),
      bookingId,
      serviceId,
      durationMinutes: service.durationMinutes,
      sortOrder: index,
    };
  });

  const booking: BookingRecord = {
    id: bookingId,
    companyId: bundle.company.id,
    locationId: bundle.location.id,
    staffId: input.staffId,
    contactName: input.contact.name,
    contactPhone: input.contact.phone,
    contactEmail: input.contact.email,
    status: "confirmed",
    startsAt: startsAt.toISOString(),
    endsAt: endsAt.toISOString(),
    idempotencyKey: input.idempotencyKey,
    cancelTokenHash: null,
    createdAt: now,
    updatedAt: now,
    items,
  };

  const outboxId = newId();
  const reminderOutboxId = newId();
  const outboxPayload = {
    companyId: bundle.company.id,
    companySlug: bundle.company.slug,
    bookingId: booking.id,
    startsAt: booking.startsAt,
    endsAt: booking.endsAt,
    staffDisplayName: staffMember.displayName,
    serviceIds: input.serviceIds,
    contactName: input.contact.name,
  };
  // Reminder stub: schedule 24h before start (or immediately if sooner).
  const reminderAt = new Date(
    Math.max(Date.now(), startsAt.getTime() - 24 * 60 * 60 * 1000),
  ).toISOString();

  if (isMemoryMockMode()) {
    const store = getMemoryStore();
    // Anti-overbook race guard in-process.
    if (
      !isSlotStillFree({
        startsAt,
        endsAt,
        staffId: input.staffId,
        bookings: store.bookings,
      })
    ) {
      return {
        ok: false,
        code: "slot_unavailable",
        message: "That time was just taken. Pick another slot.",
        status: 409,
      };
    }

    store.bookings.push(structuredClone(booking));
    store.emailOutbox.push({
      id: outboxId,
      type: "booking.confirmed",
      toEmail: input.contact.email,
      payload: outboxPayload,
      scheduledAt: now,
      sentAt: null,
      lastError: null,
      createdAt: now,
    });
    store.emailOutbox.push({
      id: reminderOutboxId,
      type: "booking.reminder",
      toEmail: input.contact.email,
      payload: outboxPayload,
      scheduledAt: reminderAt,
      sentAt: null,
      lastError: null,
      createdAt: now,
    });
    return { ok: true, booking, outboxId, reused: false };
  }

  const db = createDb();
  try {
    await db.transaction(async (tx) => {
      // Fresh busy check inside transaction.
      const existingRows = await tx
        .select()
        .from(bookings)
        .where(
          and(
            eq(bookings.companyId, bundle.company.id),
            eq(bookings.staffId, input.staffId),
          ),
        );

      const busy = existingRows.map((row) => ({
        id: row.id,
        companyId: row.companyId,
        locationId: row.locationId,
        staffId: row.staffId!,
        contactName: row.contactName ?? "",
        contactPhone: row.contactPhone,
        contactEmail: row.contactEmail,
        status: row.status,
        startsAt: row.startsAt.toISOString(),
        endsAt: row.endsAt.toISOString(),
        idempotencyKey: row.idempotencyKey,
        cancelTokenHash: row.cancelTokenHash,
        createdAt: row.createdAt.toISOString(),
        updatedAt: row.updatedAt.toISOString(),
        items: [],
      }));

      if (
        !isSlotStillFree({
          startsAt,
          endsAt,
          staffId: input.staffId,
          bookings: busy,
        })
      ) {
        throw new Error("SLOT_TAKEN");
      }

      await tx.insert(bookings).values({
        id: booking.id,
        companyId: booking.companyId,
        locationId: booking.locationId,
        staffId: booking.staffId,
        contactName: booking.contactName,
        contactPhone: booking.contactPhone,
        contactEmail: booking.contactEmail,
        status: "confirmed",
        startsAt,
        endsAt,
        idempotencyKey: booking.idempotencyKey,
      });

      await tx.insert(bookingItems).values(
        items.map((item) => ({
          id: item.id,
          bookingId: item.bookingId,
          serviceId: item.serviceId,
          durationMinutes: item.durationMinutes,
          sortOrder: item.sortOrder,
        })),
      );

      await tx.insert(consentSnapshots).values({
        bookingId: booking.id,
        consentTextId: consent.id,
        version: consent.version,
        bodySnapshot: consent.body,
        contactEmail: input.contact.email,
        contactPhone: input.contact.phone,
      });

      await tx.insert(emailOutbox).values([
        {
          id: outboxId,
          type: "booking.confirmed",
          toEmail: input.contact.email,
          payload: outboxPayload,
        },
        {
          id: reminderOutboxId,
          type: "booking.reminder",
          toEmail: input.contact.email,
          payload: outboxPayload,
          scheduledAt: new Date(reminderAt),
        },
      ]);
    });
  } catch (error) {
    if ((error as Error).message === "SLOT_TAKEN") {
      return {
        ok: false,
        code: "slot_unavailable",
        message: "That time was just taken. Pick another slot.",
        status: 409,
      };
    }
    // Unique idempotency conflict → reload
    if (String(error).includes("bookings_company_idempotency")) {
      const refreshed = await getCompanyBundleBySlug(input.companySlug);
      const again = refreshed?.bookings.find(
        (b) => b.idempotencyKey === input.idempotencyKey,
      );
      if (again) return { ok: true, booking: again, outboxId: "", reused: true };
    }
    throw error;
  }

  return { ok: true, booking, outboxId, reused: false };
}
