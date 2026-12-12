import type { Locale, SubscriptionStatus } from "@booking/domain";

export type CompanyRecord = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  defaultLocale: Locale;
  /** Soft deactivate — inactive companies cannot take new bookings. */
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
};

export type LocationRecord = {
  id: string;
  companyId: string;
  name: string;
  address: string | null;
  timezone: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
};

export type CategoryRecord = {
  id: string;
  companyId: string;
  locationId: string;
  name: string;
  sortOrder: number;
};

export type ServiceRecord = {
  id: string;
  companyId: string;
  locationId: string;
  categoryId: string | null;
  name: string;
  description: string | null;
  durationMinutes: number;
  priceCents: number | null;
  currency: string;
  isActive: boolean;
};

export type StaffRecord = {
  id: string;
  companyId: string;
  locationId: string;
  /** Linked auth user for staff “own” day-board scope. */
  userId: string | null;
  displayName: string;
  photoUrl: string | null;
  isActive: boolean;
  serviceIds: string[];
};

export type AvailabilityRuleRecord = {
  id: string;
  companyId: string;
  locationId: string;
  staffId: string;
  weekday: number;
  startTime: string;
  endTime: string;
};

export type AvailabilityBlockoutRecord = {
  id: string;
  companyId: string;
  locationId: string;
  staffId: string;
  date: string;
  isClosed: boolean;
  startTime: string | null;
  endTime: string | null;
};

export type SubscriptionRecord = {
  id: string;
  companyId: string;
  plan: "trial" | "paid_monthly";
  status: SubscriptionStatus;
  trialEndsAt: string | null;
  currentPeriodEnd: string | null;
  suspendReason: string | null;
  accessDeniedReason: string | null;
};

export type BookingItemRecord = {
  id: string;
  bookingId: string;
  serviceId: string;
  durationMinutes: number;
  sortOrder: number;
};

export type BookingRecord = {
  id: string;
  companyId: string;
  locationId: string;
  staffId: string;
  contactName: string;
  contactPhone: string;
  contactEmail: string;
  status: "pending" | "confirmed" | "completed" | "cancelled" | "no_show";
  startsAt: string;
  endsAt: string;
  idempotencyKey: string | null;
  cancelTokenHash: string | null;
  createdAt: string;
  updatedAt: string;
  items: BookingItemRecord[];
};

export type ConsentTextRecord = {
  id: string;
  companyId: string;
  version: string;
  body: string;
  locale: string;
  publishedAt: string;
};

/** Client review after a completed booking. */
export type ReviewRecord = {
  id: string;
  companyId: string;
  bookingId: string;
  staffId: string | null;
  serviceId: string | null;
  rating: number;
  body: string;
  authorName: string;
  contactPhone: string | null;
  contactEmail: string | null;
  isHidden: boolean;
  createdAt: string;
  updatedAt: string;
};

export type EmailOutboxRecord = {
  id: string;
  type: string;
  toEmail: string;
  payload: Record<string, unknown>;
  scheduledAt: string;
  sentAt: string | null;
  lastError: string | null;
  createdAt: string;
};

export type CompanyBundle = {
  company: CompanyRecord;
  /** Currently active location (exactly one per company in UI). */
  location: LocationRecord;
  /** All locations for the company (active + inactive). */
  locations: LocationRecord[];
  categories: CategoryRecord[];
  services: ServiceRecord[];
  staff: StaffRecord[];
  rules: AvailabilityRuleRecord[];
  blockouts: AvailabilityBlockoutRecord[];
  subscription: SubscriptionRecord;
  consentTexts: ConsentTextRecord[];
  bookings: BookingRecord[];
  reviews: ReviewRecord[];
  emailOutbox: EmailOutboxRecord[];
};

export type DataSourceMode = "postgres" | "memory-mock";

export type SlotOffer = {
  startsAt: string;
  endsAt: string;
  staffId: string;
  staffDisplayName: string;
};

export type InvitationRecord = {
  id: string;
  email: string;
  role:
    | "platform_owner"
    | "platform_admin"
    | "company_owner"
    | "company_admin"
    | "staff"
    | "client";
  companyId: string | null;
  tokenHash: string;
  expiresAt: string;
  acceptedAt: string | null;
  createdAt: string;
};

/** Platform list row (desktop console). */
export type PlatformCompanyRow = {
  company: CompanyRecord;
  location: LocationRecord | null;
  subscription: SubscriptionRecord;
  acceptsNewBookings: boolean;
  bookingBlockMessage: string | null;
};
