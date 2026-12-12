import { createDb } from "@booking/db";
import {
  bookingItems,
  bookings,
  consentSnapshots,
  emailOutbox,
} from "@booking/db/schema";
import type {
  BookingStatus,
  ClientBookingsLookup,
  ClientCancelBookingInput,
  CreateBookingInput,
  ListDayBookingsQuery,
  UpdateBookingStatusInput,
} from "@booking/domain";
import { and, eq } from "drizzle-orm";
import {
  computeSlots,
  eligibleStaffForServices,
  isSlotStillFree,
  totalDurationMinutes,
} from "@/lib/booking/slots";
import { formatYmdInTimeZone } from "@/lib/booking/timezone";
import {
  getCompanyBundle,
  getCompanyBundleBySlug,
} from "./company-repo";
import {
  getMemoryBundleById,
  getMemoryBundleBySlug,
  getMemoryStore,
} from "./memory-store";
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

  const gate = assertCanCreateBooking(bundle.subscription, bundle.company);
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

  const gate = assertCanCreateBooking(bundle.subscription, bundle.company);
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

function normalizePhone(phone: string): string {
  return phone.replace(/[^\d+]/g, "");
}

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

const STAFF_STATUS_TRANSITIONS: Record<
  BookingStatus,
  ReadonlyArray<UpdateBookingStatusInput["status"]>
> = {
  pending: ["confirmed", "cancelled"],
  confirmed: ["completed", "cancelled", "no_show"],
  completed: [],
  cancelled: [],
  no_show: [],
};

export type DayBoardBooking = BookingRecord & {
  staffDisplayName: string;
  serviceNames: string[];
};

export async function listDayBookings(input: {
  query: ListDayBookingsQuery;
  viewerUserId?: string | null;
}): Promise<
  | {
      ok: true;
      date: string;
      timezone: string;
      scope: "own" | "all";
      staffId: string | null;
      bookings: DayBoardBooking[];
    }
  | { ok: false; code: string; message: string; status: number }
> {
  const bundle = await getCompanyBundle();
  if (!bundle) {
    return {
      ok: false,
      code: "company_not_found",
      message: "Company not found",
      status: 404,
    };
  }

  let staffIdFilter: string | null = null;
  if (input.query.scope === "own") {
    const linked = input.viewerUserId
      ? bundle.staff.find((s) => s.userId === input.viewerUserId)
      : undefined;
    staffIdFilter = linked?.id ?? input.query.staffId ?? null;
  }

  const enriched = enrichBookings(bundle).filter((booking) => {
    const localYmd = formatYmdInTimeZone(
      new Date(booking.startsAt),
      bundle.location.timezone,
    );
    if (localYmd !== input.query.date) return false;
    if (input.query.scope === "own") {
      // Own with no resolved staff → empty until UI picks one / user is linked.
      if (!staffIdFilter || booking.staffId !== staffIdFilter) return false;
    }
    return true;
  });

  enriched.sort((a, b) => a.startsAt.localeCompare(b.startsAt));

  return {
    ok: true,
    date: input.query.date,
    timezone: bundle.location.timezone,
    scope: input.query.scope,
    staffId: staffIdFilter,
    bookings: enriched,
  };
}

export async function updateBookingStatus(input: {
  bookingId: string;
  status: UpdateBookingStatusInput["status"];
}): Promise<
  | { ok: true; booking: DayBoardBooking }
  | { ok: false; code: string; message: string; status: number }
> {
  const bundle = await getCompanyBundle();
  if (!bundle) {
    return {
      ok: false,
      code: "company_not_found",
      message: "Company not found",
      status: 404,
    };
  }

  const current = bundle.bookings.find((b) => b.id === input.bookingId);
  if (!current) {
    return {
      ok: false,
      code: "booking_not_found",
      message: "Booking not found",
      status: 404,
    };
  }

  const allowed = STAFF_STATUS_TRANSITIONS[current.status];
  if (!allowed.includes(input.status)) {
    return {
      ok: false,
      code: "invalid_status_transition",
      message: `Cannot move booking from ${current.status} to ${input.status}.`,
      status: 409,
    };
  }

  const now = nowIso();

  if (isMemoryMockMode()) {
    const store = getMemoryStore();
    const idx = store.bookings.findIndex((b) => b.id === input.bookingId);
    if (idx < 0) {
      return {
        ok: false,
        code: "booking_not_found",
        message: "Booking not found",
        status: 404,
      };
    }
    store.bookings[idx] = {
      ...store.bookings[idx],
      status: input.status,
      updatedAt: now,
    };
    const refreshed = await getCompanyBundle();
    const row = enrichBookings(refreshed!).find((b) => b.id === input.bookingId)!;
    return { ok: true, booking: row };
  }

  const db = createDb();
  await db
    .update(bookings)
    .set({ status: input.status, updatedAt: new Date() })
    .where(
      and(
        eq(bookings.id, input.bookingId),
        eq(bookings.companyId, bundle.company.id),
      ),
    );

  const refreshed = await getCompanyBundle();
  const row = enrichBookings(refreshed!).find((b) => b.id === input.bookingId);
  if (!row) {
    return {
      ok: false,
      code: "booking_not_found",
      message: "Booking not found after update",
      status: 404,
    };
  }
  return { ok: true, booking: row };
}

export type ClientBookingView = DayBoardBooking & {
  companySlug: string;
  companyName: string;
  timezone: string;
  /** Present when a review already exists for this booking. */
  reviewId: string | null;
  canReview: boolean;
};

export async function listClientBookings(input: {
  slug: string;
  lookup: ClientBookingsLookup;
}): Promise<
  | {
      ok: true;
      upcoming: ClientBookingView[];
      past: ClientBookingView[];
    }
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

  const phone = input.lookup.phone
    ? normalizePhone(input.lookup.phone)
    : null;
  const email = input.lookup.email
    ? normalizeEmail(input.lookup.email)
    : null;

  const reviewByBooking = new Map(
    bundle.reviews.map((r) => [r.bookingId, r.id]),
  );

  const matched = enrichBookings(bundle)
    .filter((booking) => {
      const phoneOk = phone
        ? normalizePhone(booking.contactPhone) === phone
        : false;
      const emailOk = email
        ? normalizeEmail(booking.contactEmail) === email
        : false;
      return phoneOk || emailOk;
    })
    .map((booking): ClientBookingView => {
      const reviewId = reviewByBooking.get(booking.id) ?? null;
      return {
        ...booking,
        companySlug: bundle.company.slug,
        companyName: bundle.company.name,
        timezone: bundle.location.timezone,
        reviewId,
        canReview: booking.status === "completed" && !reviewId,
      };
    });

  const now = Date.now();
  const upcoming: ClientBookingView[] = [];
  const past: ClientBookingView[] = [];

  for (const booking of matched) {
    const isPast =
      booking.status === "completed" ||
      booking.status === "cancelled" ||
      booking.status === "no_show" ||
      new Date(booking.endsAt).getTime() < now;
    if (isPast) past.push(booking);
    else upcoming.push(booking);
  }

  upcoming.sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  past.sort((a, b) => b.startsAt.localeCompare(a.startsAt));

  return { ok: true, upcoming, past };
}

export async function cancelClientBooking(
  input: ClientCancelBookingInput & { slug: string },
): Promise<
  | { ok: true; booking: ClientBookingView }
  | { ok: false; code: string; message: string; status: number }
> {
  const lookupResult = await listClientBookings({
    slug: input.slug,
    lookup: { phone: input.phone, email: input.email },
  });
  if (!lookupResult.ok) return lookupResult;

  const all = [...lookupResult.upcoming, ...lookupResult.past];
  const target = all.find((b) => b.id === input.bookingId);
  if (!target) {
    return {
      ok: false,
      code: "booking_not_found",
      message: "Booking not found for this contact.",
      status: 404,
    };
  }

  if (target.status === "cancelled") {
    return { ok: true, booking: target };
  }
  if (target.status === "completed" || target.status === "no_show") {
    return {
      ok: false,
      code: "invalid_status_transition",
      message: `Cannot cancel a ${target.status} booking.`,
      status: 409,
    };
  }

  // Client cancel is allowed without time limit (architecture lock A1).
  if (isMemoryMockMode()) {
    const companyStore =
      getMemoryBundleBySlug(input.slug) ??
      getMemoryBundleById(target.companyId);
    if (!companyStore) {
      return {
        ok: false,
        code: "company_not_found",
        message: "Booking link not found",
        status: 404,
      };
    }
    const idx = companyStore.bookings.findIndex((b) => b.id === input.bookingId);
    if (idx < 0) {
      return {
        ok: false,
        code: "booking_not_found",
        message: "Booking not found",
        status: 404,
      };
    }
    companyStore.bookings[idx] = {
      ...companyStore.bookings[idx],
      status: "cancelled",
      updatedAt: nowIso(),
    };
  } else {
    const db = createDb();
    await db
      .update(bookings)
      .set({ status: "cancelled", updatedAt: new Date() })
      .where(eq(bookings.id, input.bookingId));
  }

  const refreshed = await listClientBookings({
    slug: input.slug,
    lookup: { phone: input.phone, email: input.email },
  });
  if (!refreshed.ok) return refreshed;
  const booking =
    refreshed.upcoming.find((b) => b.id === input.bookingId) ??
    refreshed.past.find((b) => b.id === input.bookingId);
  if (!booking) {
    return {
      ok: false,
      code: "booking_not_found",
      message: "Booking not found after cancel",
      status: 404,
    };
  }
  return { ok: true, booking };
}

function enrichBookings(bundle: CompanyBundle): DayBoardBooking[] {
  const staffName = new Map(
    bundle.staff.map((s) => [s.id, s.displayName] as const),
  );
  const serviceName = new Map(
    bundle.services.map((s) => [s.id, s.name] as const),
  );

  return bundle.bookings.map((booking) => ({
    ...booking,
    staffDisplayName: staffName.get(booking.staffId) ?? "Staff",
    serviceNames: [...booking.items]
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map((item) => serviceName.get(item.serviceId) ?? "Service"),
  }));
}
