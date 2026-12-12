import { createDb, TRIAL_DAYS } from "@booking/db";
import {
  companies,
  consentTexts,
  invitations,
  locations,
  subscriptions,
} from "@booking/db/schema";
import type {
  AccessDenyCompanyInput,
  CreateCompanyInput,
  CreateInvitationInput,
  ReactivateCompanyInput,
  SetCompanyActiveInput,
  SetSubscriptionEndDateInput,
  SuspendCompanyInput,
  UpdatePlatformCompanyInput,
} from "@booking/domain";
import { getMessages, type AppLocale } from "@booking/i18n";
import { eq } from "drizzle-orm";
import {
  DEFAULT_CONSENT_BODY_EN,
  mainLocationName,
} from "@/lib/i18n/defaults";
import {
  getMemoryBundleById,
  getMemoryRegistry,
  listMemoryBundles,
  upsertMemoryBundle,
} from "./memory-store";
import { isMemoryMockMode } from "./mode";
import { assertCanCreateBooking } from "./subscription-gate";
import type {
  CompanyBundle,
  InvitationRecord,
  PlatformCompanyRow,
  SubscriptionRecord,
} from "./types";

function newId(): string {
  return crypto.randomUUID();
}

function nowIso(): string {
  return new Date().toISOString();
}

function addDaysIso(days: number, from = new Date()): string {
  const d = new Date(from);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString();
}

function toPlatformRow(bundle: CompanyBundle): PlatformCompanyRow {
  const gate = assertCanCreateBooking(bundle.subscription, bundle.company);
  return {
    company: bundle.company,
    location: bundle.location,
    subscription: bundle.subscription,
    acceptsNewBookings: gate.allowed,
    bookingBlockMessage: gate.allowed ? null : gate.message,
  };
}

function emptyCompanyBundle(input: {
  companyId: string;
  locationId: string;
  subscriptionId: string;
  consentId: string;
  name: string;
  slug: string;
  description?: string | null;
  defaultLocale: CompanyBundle["company"]["defaultLocale"];
  trialEndsAt: string;
}): CompanyBundle {
  const now = nowIso();
  const locationLabel = mainLocationName(input.defaultLocale);
  const consentBody =
    getMessages(input.defaultLocale as AppLocale).consent.defaultBody ??
    DEFAULT_CONSENT_BODY_EN;
  return {
    company: {
      id: input.companyId,
      name: input.name,
      slug: input.slug,
      description: input.description ?? null,
      defaultLocale: input.defaultLocale,
      isActive: true,
      createdAt: now,
      updatedAt: now,
    },
    location: {
      id: input.locationId,
      companyId: input.companyId,
      name: locationLabel,
      address: null,
      timezone: "Europe/Kyiv",
      isActive: true,
      createdAt: now,
      updatedAt: now,
    },
    locations: [
      {
        id: input.locationId,
        companyId: input.companyId,
        name: locationLabel,
        address: null,
        timezone: "Europe/Kyiv",
        isActive: true,
        createdAt: now,
        updatedAt: now,
      },
    ],
    categories: [],
    services: [],
    staff: [],
    rules: [],
    blockouts: [],
    subscription: {
      id: input.subscriptionId,
      companyId: input.companyId,
      plan: "trial",
      status: "trial",
      trialEndsAt: input.trialEndsAt,
      currentPeriodEnd: input.trialEndsAt,
      suspendReason: null,
      accessDeniedReason: null,
    },
    consentTexts: [
      {
        id: input.consentId,
        companyId: input.companyId,
        version: "v1",
        locale: input.defaultLocale,
        body: consentBody,
        publishedAt: now,
      },
    ],
    bookings: [],
    reviews: [],
    emailOutbox: [],
  };
}

export async function listPlatformCompanies(): Promise<PlatformCompanyRow[]> {
  if (isMemoryMockMode()) {
    return listMemoryBundles()
      .map(toPlatformRow)
      .sort((a, b) => a.company.name.localeCompare(b.company.name));
  }

  const db = createDb();
  const companyRows = await db.select().from(companies);
  const rows: PlatformCompanyRow[] = [];

  for (const company of companyRows) {
    const [subscription] = await db
      .select()
      .from(subscriptions)
      .where(eq(subscriptions.companyId, company.id))
      .limit(1);
    if (!subscription) continue;

    const [location] = await db
      .select()
      .from(locations)
      .where(eq(locations.companyId, company.id))
      .limit(1);

    const sub: SubscriptionRecord = {
      id: subscription.id,
      companyId: subscription.companyId,
      plan: subscription.plan,
      status: subscription.status,
      trialEndsAt: subscription.trialEndsAt?.toISOString() ?? null,
      currentPeriodEnd: subscription.currentPeriodEnd?.toISOString() ?? null,
      suspendReason: subscription.suspendReason,
      accessDeniedReason: subscription.accessDeniedReason,
    };
    const companyRecord = {
      id: company.id,
      name: company.name,
      slug: company.slug,
      description: company.description ?? null,
      defaultLocale: company.defaultLocale,
      isActive: company.isActive,
      createdAt: company.createdAt.toISOString(),
      updatedAt: company.updatedAt.toISOString(),
    };
    const gate = assertCanCreateBooking(sub, companyRecord);
    rows.push({
      company: companyRecord,
      location: location
        ? {
            id: location.id,
            companyId: location.companyId,
            name: location.name,
            address: location.address,
            timezone: location.timezone,
            isActive: location.isActive,
            createdAt: location.createdAt.toISOString(),
            updatedAt: location.updatedAt.toISOString(),
          }
        : null,
      subscription: sub,
      acceptsNewBookings: gate.allowed,
      bookingBlockMessage: gate.allowed ? null : gate.message,
    });
  }

  return rows.sort((a, b) => a.company.name.localeCompare(b.company.name));
}

export async function createPlatformCompany(
  input: CreateCompanyInput,
): Promise<PlatformCompanyRow> {
  const companyId = newId();
  const locationId = newId();
  const subscriptionId = newId();
  const consentId = newId();
  const trialEndsAt = addDaysIso(TRIAL_DAYS);

  const description = input.description?.trim()
    ? input.description.trim()
    : null;

  if (isMemoryMockMode()) {
    const existing = listMemoryBundles().find(
      (b) => b.company.slug === input.slug,
    );
    if (existing) {
      throw new Error(`Slug already in use: ${input.slug}`);
    }
    const bundle = emptyCompanyBundle({
      companyId,
      locationId,
      subscriptionId,
      consentId,
      name: input.name,
      slug: input.slug,
      description,
      defaultLocale: input.defaultLocale,
      trialEndsAt,
    });
    upsertMemoryBundle(bundle);
    return toPlatformRow(bundle);
  }

  const db = createDb();
  await db.transaction(async (tx) => {
    await tx.insert(companies).values({
      id: companyId,
      name: input.name,
      slug: input.slug,
      description,
      defaultLocale: input.defaultLocale,
      isActive: true,
    });
    await tx.insert(locations).values({
      id: locationId,
      companyId,
      name: mainLocationName(input.defaultLocale),
      timezone: "Europe/Kyiv",
      isActive: true,
    });
    await tx.insert(subscriptions).values({
      id: subscriptionId,
      companyId,
      plan: "trial",
      status: "trial",
      trialEndsAt: new Date(trialEndsAt),
      currentPeriodEnd: new Date(trialEndsAt),
    });
    await tx.insert(consentTexts).values({
      id: consentId,
      companyId,
      version: "v1",
      locale: input.defaultLocale,
      body:
        getMessages(input.defaultLocale as AppLocale).consent.defaultBody ??
        DEFAULT_CONSENT_BODY_EN,
    });
  });

  const rows = await listPlatformCompanies();
  const created = rows.find((r) => r.company.id === companyId);
  if (!created) throw new Error("Failed to load created company");
  return created;
}

export async function updatePlatformCompany(
  input: UpdatePlatformCompanyInput,
): Promise<PlatformCompanyRow> {
  const description =
    input.description === undefined
      ? undefined
      : input.description?.trim()
        ? input.description.trim()
        : null;

  if (isMemoryMockMode()) {
    const bundle = getMemoryBundleById(input.companyId);
    if (!bundle) throw new Error("Company not found");
    const slugTaken = listMemoryBundles().some(
      (row) =>
        row.company.slug === input.slug &&
        row.company.id !== input.companyId,
    );
    if (slugTaken) throw new Error(`Slug already in use: ${input.slug}`);
    bundle.company = {
      ...bundle.company,
      name: input.name,
      slug: input.slug,
      description:
        description === undefined ? bundle.company.description : description,
      defaultLocale: input.defaultLocale,
      updatedAt: nowIso(),
    };
    upsertMemoryBundle(bundle);
    return toPlatformRow(bundle);
  }

  const db = createDb();
  const [existing] = await db
    .select()
    .from(companies)
    .where(eq(companies.id, input.companyId))
    .limit(1);
  if (!existing) throw new Error("Company not found");

  const [slugHit] = await db
    .select({ id: companies.id })
    .from(companies)
    .where(eq(companies.slug, input.slug))
    .limit(1);
  if (slugHit && slugHit.id !== input.companyId) {
    throw new Error(`Slug already in use: ${input.slug}`);
  }

  await db
    .update(companies)
    .set({
      name: input.name,
      slug: input.slug,
      ...(description !== undefined ? { description } : {}),
      defaultLocale: input.defaultLocale,
      updatedAt: new Date(),
    })
    .where(eq(companies.id, input.companyId));

  const rows = await listPlatformCompanies();
  const row = rows.find((r) => r.company.id === input.companyId);
  if (!row) throw new Error("Company not found after update");
  return row;
}

export async function setCompanyActive(
  input: SetCompanyActiveInput,
): Promise<PlatformCompanyRow> {
  if (isMemoryMockMode()) {
    const bundle = getMemoryBundleById(input.companyId);
    if (!bundle) throw new Error("Company not found");
    bundle.company = {
      ...bundle.company,
      isActive: input.isActive,
      updatedAt: nowIso(),
    };
    upsertMemoryBundle(bundle);
    return toPlatformRow(bundle);
  }

  const db = createDb();
  const [existing] = await db
    .select({ id: companies.id })
    .from(companies)
    .where(eq(companies.id, input.companyId))
    .limit(1);
  if (!existing) throw new Error("Company not found");

  await db
    .update(companies)
    .set({
      isActive: input.isActive,
      updatedAt: new Date(),
    })
    .where(eq(companies.id, input.companyId));

  const rows = await listPlatformCompanies();
  const row = rows.find((r) => r.company.id === input.companyId);
  if (!row) throw new Error("Company not found after update");
  return row;
}

async function mutateSubscription(
  companyId: string,
  mutate: (sub: SubscriptionRecord) => SubscriptionRecord,
): Promise<PlatformCompanyRow> {
  if (isMemoryMockMode()) {
    const bundle = getMemoryBundleById(companyId);
    if (!bundle) throw new Error("Company not found");
    bundle.subscription = mutate(bundle.subscription);
    upsertMemoryBundle(bundle);
    return toPlatformRow(bundle);
  }

  const db = createDb();
  const [current] = await db
    .select()
    .from(subscriptions)
    .where(eq(subscriptions.companyId, companyId))
    .limit(1);
  if (!current) throw new Error("Subscription not found");

  const mapped: SubscriptionRecord = {
    id: current.id,
    companyId: current.companyId,
    plan: current.plan,
    status: current.status,
    trialEndsAt: current.trialEndsAt?.toISOString() ?? null,
    currentPeriodEnd: current.currentPeriodEnd?.toISOString() ?? null,
    suspendReason: current.suspendReason,
    accessDeniedReason: current.accessDeniedReason,
  };
  const next = mutate(mapped);

  await db
    .update(subscriptions)
    .set({
      plan: next.plan,
      status: next.status,
      trialEndsAt: next.trialEndsAt ? new Date(next.trialEndsAt) : null,
      currentPeriodEnd: next.currentPeriodEnd
        ? new Date(next.currentPeriodEnd)
        : null,
      suspendReason: next.suspendReason,
      accessDeniedReason: next.accessDeniedReason,
      updatedAt: new Date(),
    })
    .where(eq(subscriptions.companyId, companyId));

  const rows = await listPlatformCompanies();
  const row = rows.find((r) => r.company.id === companyId);
  if (!row) throw new Error("Company not found after update");
  return row;
}

/** Manual invoice path: set/extend paid-until end date. */
export async function setSubscriptionEndDate(
  input: SetSubscriptionEndDateInput,
): Promise<PlatformCompanyRow> {
  return mutateSubscription(input.companyId, (sub) => ({
    ...sub,
    currentPeriodEnd: new Date(input.currentPeriodEnd).toISOString(),
    plan: input.markPaidActive ? "paid_monthly" : sub.plan,
    status: input.markPaidActive ? "active" : sub.status,
    suspendReason: input.markPaidActive ? null : sub.suspendReason,
    accessDeniedReason: input.markPaidActive ? null : sub.accessDeniedReason,
  }));
}

export async function suspendCompany(
  input: SuspendCompanyInput,
): Promise<PlatformCompanyRow> {
  return mutateSubscription(input.companyId, (sub) => ({
    ...sub,
    status: "suspended",
    suspendReason: input.reason,
  }));
}

export async function reactivateCompany(
  input: ReactivateCompanyInput,
): Promise<PlatformCompanyRow> {
  return mutateSubscription(input.companyId, (sub) => {
    const end =
      input.currentPeriodEnd?.toISOString() ??
      sub.currentPeriodEnd ??
      addDaysIso(30);
    return {
      ...sub,
      status: "active",
      plan: "paid_monthly",
      currentPeriodEnd: end,
      suspendReason: null,
      accessDeniedReason: null,
    };
  });
}

/**
 * Platform access_denied with explainable copy.
 * Same booking gate as suspended: block new bookings only.
 */
export async function accessDenyCompany(
  input: AccessDenyCompanyInput,
): Promise<PlatformCompanyRow> {
  return mutateSubscription(input.companyId, (sub) => ({
    ...sub,
    status: "access_denied",
    accessDeniedReason: input.reason,
  }));
}

export async function createInvitation(
  input: CreateInvitationInput,
): Promise<InvitationRecord & { rawToken: string }> {
  const { createInvitationWithToken } = await import("./auth-repo");
  const { invitation, rawToken } = await createInvitationWithToken(input);
  return { ...invitation, rawToken };
}

export async function listInvitations(): Promise<InvitationRecord[]> {
  if (isMemoryMockMode()) {
    return structuredClone(getMemoryRegistry().invitations);
  }

  const db = createDb();
  const rows = await db.select().from(invitations);
  return rows.map((row) => ({
    id: row.id,
    email: row.email,
    role: row.role,
    companyId: row.companyId,
    tokenHash: row.tokenHash,
    expiresAt: row.expiresAt.toISOString(),
    acceptedAt: row.acceptedAt?.toISOString() ?? null,
    createdAt: row.createdAt.toISOString(),
  }));
}

/** Copy helpers for Platform ops explaining booking blocks to companies. */
export function platformAccessCopy(row: PlatformCompanyRow): {
  statusLabel: string;
  companyFacingMessage: string;
  opsNote: string;
} {
  if (!row.company.isActive) {
    return {
      statusLabel: "Inactive",
      companyFacingMessage:
        "This company is deactivated. New online bookings are blocked; existing appointments stay.",
      opsNote:
        "Soft deactivate — reactivate the company to allow new bookings again.",
    };
  }

  const { subscription } = row;
  if (subscription.status === "trial") {
    return {
      statusLabel: "Trial",
      companyFacingMessage: `Trial active until ${subscription.trialEndsAt?.slice(0, 10) ?? "—"}.`,
      opsNote: "New bookings allowed during trial.",
    };
  }
  if (subscription.status === "active") {
    return {
      statusLabel: "Active",
      companyFacingMessage: `Paid until ${subscription.currentPeriodEnd?.slice(0, 10) ?? "—"}.`,
      opsNote: "Manual billing — extend end date after invoice.",
    };
  }
  if (subscription.status === "suspended") {
    return {
      statusLabel: "Suspended",
      companyFacingMessage:
        subscription.suspendReason?.trim() ||
        "Subscription suspended. New online bookings are paused; existing appointments stay.",
      opsNote:
        "Gate blocks NEW bookings only. Reactivate or extend end date after payment.",
    };
  }
  return {
    statusLabel: "Access denied",
    companyFacingMessage:
      subscription.accessDeniedReason?.trim() ||
      "Access denied by the platform. New online bookings are blocked.",
    opsNote:
      "Use a clear reason — shown to company/client when booking is blocked.",
  };
}
