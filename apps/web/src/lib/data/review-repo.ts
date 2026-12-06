import { createDb } from "@booking/db";
import { reviews } from "@booking/db/schema";
import type {
  CreateReviewInput,
  ModerateReviewInput,
} from "@booking/domain";
import { and, eq } from "drizzle-orm";
import {
  getCompanyBundle,
  getCompanyBundleBySlug,
} from "./company-repo";
import {
  getMemoryBundleBySlug,
  getMemoryStore,
} from "./memory-store";
import { isMemoryMockMode } from "./mode";
import type { ReviewRecord } from "./types";

function newId(): string {
  return crypto.randomUUID();
}

function nowIso(): string {
  return new Date().toISOString();
}

function normalizePhone(phone: string): string {
  return phone.replace(/[^\d+]/g, "");
}

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export type ReviewView = ReviewRecord & {
  staffDisplayName: string | null;
  serviceName: string | null;
};

function enrichReview(
  review: ReviewRecord,
  staffNameById: Map<string, string>,
  serviceNameById: Map<string, string>,
): ReviewView {
  return {
    ...review,
    staffDisplayName: review.staffId
      ? (staffNameById.get(review.staffId) ?? null)
      : null,
    serviceName: review.serviceId
      ? (serviceNameById.get(review.serviceId) ?? null)
      : null,
  };
}

export async function createClientReview(
  input: CreateReviewInput & { slug: string },
): Promise<
  | { ok: true; review: ReviewView }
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

  const booking = bundle.bookings.find((b) => b.id === input.bookingId);
  if (!booking || booking.companyId !== bundle.company.id) {
    return {
      ok: false,
      code: "booking_not_found",
      message: "Booking not found",
      status: 404,
    };
  }

  if (booking.status !== "completed") {
    return {
      ok: false,
      code: "booking_not_completed",
      message: "Reviews are only allowed after a completed booking.",
      status: 409,
    };
  }

  const phone = input.phone ? normalizePhone(input.phone) : null;
  const email = input.email ? normalizeEmail(input.email) : null;
  const phoneOk = phone
    ? normalizePhone(booking.contactPhone) === phone
    : false;
  const emailOk = email
    ? normalizeEmail(booking.contactEmail) === email
    : false;
  if (!phoneOk && !emailOk) {
    return {
      ok: false,
      code: "contact_mismatch",
      message: "Phone or email must match the booking contact.",
      status: 403,
    };
  }

  if (bundle.reviews.some((r) => r.bookingId === booking.id)) {
    return {
      ok: false,
      code: "review_exists",
      message: "This booking already has a review.",
      status: 409,
    };
  }

  const primaryServiceId =
    [...booking.items].sort((a, b) => a.sortOrder - b.sortOrder)[0]
      ?.serviceId ?? null;

  const now = nowIso();
  const record: ReviewRecord = {
    id: newId(),
    companyId: bundle.company.id,
    bookingId: booking.id,
    staffId: booking.staffId,
    serviceId: primaryServiceId,
    rating: input.rating,
    body: input.body.trim(),
    authorName: booking.contactName || "Client",
    contactPhone: booking.contactPhone,
    contactEmail: booking.contactEmail,
    isHidden: false,
    createdAt: now,
    updatedAt: now,
  };

  if (isMemoryMockMode()) {
    const store =
      getMemoryBundleBySlug(input.slug) ?? getMemoryStore();
    store.reviews.push(record);
  } else {
    const db = createDb();
    try {
      await db.insert(reviews).values({
        id: record.id,
        companyId: record.companyId,
        bookingId: record.bookingId,
        staffId: record.staffId,
        serviceId: record.serviceId,
        rating: record.rating,
        body: record.body,
        authorName: record.authorName,
        contactPhone: record.contactPhone,
        contactEmail: record.contactEmail,
        isHidden: false,
        createdAt: new Date(record.createdAt),
        updatedAt: new Date(record.updatedAt),
      });
    } catch (error) {
      const message = (error as Error).message;
      if (message.includes("reviews_booking_uidx") || message.includes("unique")) {
        return {
          ok: false,
          code: "review_exists",
          message: "This booking already has a review.",
          status: 409,
        };
      }
      throw error;
    }
  }

  const staffNameById = new Map(
    bundle.staff.map((s) => [s.id, s.displayName]),
  );
  const serviceNameById = new Map(
    bundle.services.map((s) => [s.id, s.name]),
  );
  return { ok: true, review: enrichReview(record, staffNameById, serviceNameById) };
}

export async function listCompanyReviews(input?: {
  includeHidden?: boolean;
}): Promise<
  | { ok: true; reviews: ReviewView[] }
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

  const includeHidden = input?.includeHidden ?? true;
  const staffNameById = new Map(
    bundle.staff.map((s) => [s.id, s.displayName]),
  );
  const serviceNameById = new Map(
    bundle.services.map((s) => [s.id, s.name]),
  );

  const rows = bundle.reviews
    .filter((r) => includeHidden || !r.isHidden)
    .slice()
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((r) => enrichReview(r, staffNameById, serviceNameById));

  return { ok: true, reviews: rows };
}

export async function moderateCompanyReview(input: {
  reviewId: string;
  patch: ModerateReviewInput;
}): Promise<
  | { ok: true; review: ReviewView }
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

  const existing = bundle.reviews.find((r) => r.id === input.reviewId);
  if (!existing) {
    return {
      ok: false,
      code: "review_not_found",
      message: "Review not found",
      status: 404,
    };
  }

  const now = nowIso();

  if (isMemoryMockMode()) {
    const store = getMemoryStore();
    const idx = store.reviews.findIndex((r) => r.id === input.reviewId);
    if (idx < 0) {
      return {
        ok: false,
        code: "review_not_found",
        message: "Review not found",
        status: 404,
      };
    }
    store.reviews[idx] = {
      ...store.reviews[idx],
      isHidden: input.patch.isHidden,
      updatedAt: now,
    };
  } else {
    const db = createDb();
    await db
      .update(reviews)
      .set({ isHidden: input.patch.isHidden, updatedAt: new Date() })
      .where(
        and(
          eq(reviews.id, input.reviewId),
          eq(reviews.companyId, bundle.company.id),
        ),
      );
  }

  const refreshed = await getCompanyBundle();
  const row = refreshed?.reviews.find((r) => r.id === input.reviewId);
  if (!row) {
    return {
      ok: false,
      code: "review_not_found",
      message: "Review not found after update",
      status: 404,
    };
  }

  const staffNameById = new Map(
    (refreshed?.staff ?? []).map((s) => [s.id, s.displayName]),
  );
  const serviceNameById = new Map(
    (refreshed?.services ?? []).map((s) => [s.id, s.name]),
  );
  return {
    ok: true,
    review: enrichReview(row, staffNameById, serviceNameById),
  };
}
