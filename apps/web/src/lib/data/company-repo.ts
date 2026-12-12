import { createDb, TRIAL_DAYS } from "@booking/db";
import {
  availabilityExceptions,
  availabilityRules,
  bookingItems,
  bookings,
  companies,
  consentTexts,
  emailOutbox,
  locations,
  memberships,
  reviews,
  serviceCategories,
  services,
  staff,
  staffServices,
  subscriptions,
} from "@booking/db/schema";
import type {
  ActivateLocationInput,
  AvailabilityBlockoutInput,
  AvailabilityRuleInput,
  OnboardCompanyInput,
  UpdateActiveLocationInput,
  UpdateCompanyProfileInput,
  UpsertCategoryInput,
  UpsertLocationInput,
  UpsertServiceInput,
  UpsertStaffInput,
} from "@booking/domain";
import { and, asc, eq, inArray } from "drizzle-orm";
import { getMessages, type AppLocale } from "@booking/i18n";
import {
  DEFAULT_CONSENT_BODY_EN,
  mainLocationName,
} from "@/lib/i18n/defaults";
import { DEMO } from "./demo-ids";
import {
  getMemoryBundleById,
  getMemoryBundleBySlug,
  getMemoryRegistry,
  getMemoryStore,
  listMemoryBundles,
  upsertMemoryBundle,
} from "./memory-store";
import { getDataSourceMode, isMemoryMockMode } from "./mode";
import type {
  AvailabilityBlockoutRecord,
  AvailabilityRuleRecord,
  BookingRecord,
  CategoryRecord,
  CompanyBundle,
  CompanyRecord,
  ConsentTextRecord,
  EmailOutboxRecord,
  LocationRecord,
  ReviewRecord,
  ServiceRecord,
  StaffRecord,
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

function getDb() {
  return createDb(process.env.DATABASE_URL);
}

function mapCompany(row: typeof companies.$inferSelect): CompanyRecord {
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    description: row.description ?? null,
    defaultLocale: row.defaultLocale,
    isActive: row.isActive,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

function mapLocation(row: typeof locations.$inferSelect): LocationRecord {
  return {
    id: row.id,
    companyId: row.companyId,
    name: row.name,
    address: row.address,
    timezone: row.timezone,
    isActive: row.isActive,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

/** Resolve the active location; fall back to first if flags are inconsistent. */
export function resolveActiveLocation(
  all: LocationRecord[],
): LocationRecord | null {
  if (all.length === 0) return null;
  return all.find((loc) => loc.isActive) ?? all[0] ?? null;
}

/**
 * Company editors + public book use one active location at a time.
 * Keep full `locations` list; scope location-owned entities to the active id.
 */
export function scopeBundleToActiveLocation(
  bundle: CompanyBundle,
): CompanyBundle {
  const active =
    resolveActiveLocation(bundle.locations) ??
    bundle.location ??
    null;
  if (!active) return bundle;
  const locationId = active.id;
  return {
    ...bundle,
    location: { ...active, isActive: true },
    locations: bundle.locations.map((loc) => ({
      ...loc,
      isActive: loc.id === locationId,
    })),
    categories: bundle.categories.filter((c) => c.locationId === locationId),
    services: bundle.services.filter((s) => s.locationId === locationId),
    staff: bundle.staff.filter((s) => s.locationId === locationId),
    rules: bundle.rules.filter((r) => r.locationId === locationId),
    blockouts: bundle.blockouts.filter((b) => b.locationId === locationId),
    bookings: bundle.bookings.filter((b) => b.locationId === locationId),
  };
}

function syncActiveLocationPointer(store: CompanyBundle): void {
  const active = resolveActiveLocation(store.locations);
  if (!active) {
    throw new Error("Company has no locations");
  }
  store.location = { ...active, isActive: true };
  store.locations = store.locations.map((loc) => ({
    ...loc,
    isActive: loc.id === active.id,
  }));
}

function mapSubscription(
  row: typeof subscriptions.$inferSelect,
): SubscriptionRecord {
  return {
    id: row.id,
    companyId: row.companyId,
    plan: row.plan,
    status: row.status,
    trialEndsAt: row.trialEndsAt?.toISOString() ?? null,
    currentPeriodEnd: row.currentPeriodEnd?.toISOString() ?? null,
    suspendReason: row.suspendReason,
    accessDeniedReason: row.accessDeniedReason,
  };
}

async function loadStaffWithServices(
  db: ReturnType<typeof getDb>,
  companyId: string,
): Promise<StaffRecord[]> {
  const staffRows = await db
    .select()
    .from(staff)
    .where(eq(staff.companyId, companyId))
    .orderBy(asc(staff.displayName));

  if (staffRows.length === 0) return [];

  const links = await db
    .select()
    .from(staffServices)
    .where(eq(staffServices.companyId, companyId));

  const byStaff = new Map<string, string[]>();
  for (const link of links) {
    const list = byStaff.get(link.staffId) ?? [];
    list.push(link.serviceId);
    byStaff.set(link.staffId, list);
  }

  return staffRows.map((row) => ({
    id: row.id,
    companyId: row.companyId,
    locationId: row.locationId,
    userId: row.userId,
    displayName: row.displayName,
    photoUrl: row.photoUrl ?? null,
    isActive: row.isActive,
    serviceIds: byStaff.get(row.id) ?? [],
  }));
}

async function loadPostgresBundleByCompanyId(
  companyId: string,
): Promise<CompanyBundle | null> {
  const db = getDb();
  const [companyRow] = await db
    .select()
    .from(companies)
    .where(eq(companies.id, companyId))
    .limit(1);
  if (!companyRow) return null;

  const locationRows = await db
    .select()
    .from(locations)
    .where(eq(locations.companyId, companyId))
    .orderBy(asc(locations.name));

  const allLocations = locationRows.map(mapLocation);
  const activeLocation = resolveActiveLocation(allLocations);
  if (!activeLocation) {
    throw new Error("Active location missing for company");
  }

  const [subscriptionRow] = await db
    .select()
    .from(subscriptions)
    .where(eq(subscriptions.companyId, companyId))
    .limit(1);

  if (!subscriptionRow) {
    throw new Error("Subscription missing for company");
  }

  const categoryRows = await db
    .select()
    .from(serviceCategories)
    .where(eq(serviceCategories.companyId, companyId))
    .orderBy(asc(serviceCategories.sortOrder), asc(serviceCategories.name));

  const serviceRows = await db
    .select()
    .from(services)
    .where(eq(services.companyId, companyId))
    .orderBy(asc(services.name));

  const ruleRows = await db
    .select()
    .from(availabilityRules)
    .where(eq(availabilityRules.companyId, companyId));

  const blockoutRows = await db
    .select()
    .from(availabilityExceptions)
    .where(eq(availabilityExceptions.companyId, companyId));

  const staffRecords = await loadStaffWithServices(db, companyId);

  const bookingRows = await db
    .select()
    .from(bookings)
    .where(eq(bookings.companyId, companyId));
  const bookingIds = bookingRows.map((row) => row.id);
  const allItems =
    bookingIds.length === 0
      ? []
      : await db
          .select()
          .from(bookingItems)
          .where(inArray(bookingItems.bookingId, bookingIds));

  const itemsByBooking = new Map<string, typeof allItems>();
  for (const item of allItems) {
    const list = itemsByBooking.get(item.bookingId) ?? [];
    list.push(item);
    itemsByBooking.set(item.bookingId, list);
  }

  const consentRows = await db
    .select()
    .from(consentTexts)
    .where(eq(consentTexts.companyId, companyId));

  const reviewRows = await db
    .select()
    .from(reviews)
    .where(eq(reviews.companyId, companyId));

  const outboxRows = await db.select().from(emailOutbox).limit(100);

  const full: CompanyBundle = {
    company: mapCompany(companyRow),
    location: { ...activeLocation, isActive: true },
    locations: allLocations.map((loc) => ({
      ...loc,
      isActive: loc.id === activeLocation.id,
    })),
    categories: categoryRows.map(
      (row): CategoryRecord => ({
        id: row.id,
        companyId: row.companyId,
        locationId: row.locationId,
        name: row.name,
        sortOrder: row.sortOrder,
      }),
    ),
    services: serviceRows.map(
      (row): ServiceRecord => ({
        id: row.id,
        companyId: row.companyId,
        locationId: row.locationId,
        categoryId: row.categoryId,
        name: row.name,
        description: row.description ?? null,
        durationMinutes: row.durationMinutes,
        priceCents: row.priceCents,
        currency: row.currency,
        isActive: row.isActive,
      }),
    ),
    staff: staffRecords,
    rules: ruleRows.map(
      (row): AvailabilityRuleRecord => ({
        id: row.id,
        companyId: row.companyId,
        locationId: row.locationId,
        staffId: row.staffId,
        weekday: row.weekday,
        startTime: String(row.startTime).slice(0, 5),
        endTime: String(row.endTime).slice(0, 5),
      }),
    ),
    blockouts: blockoutRows.map(
      (row): AvailabilityBlockoutRecord => ({
        id: row.id,
        companyId: row.companyId,
        locationId: row.locationId,
        staffId: row.staffId,
        date: String(row.date),
        isClosed: row.isClosed,
        startTime: row.startTime ? String(row.startTime).slice(0, 5) : null,
        endTime: row.endTime ? String(row.endTime).slice(0, 5) : null,
      }),
    ),
    subscription: mapSubscription(subscriptionRow),
    consentTexts: consentRows.map(
      (row): ConsentTextRecord => ({
        id: row.id,
        companyId: row.companyId,
        version: row.version,
        body: row.body,
        locale: row.locale,
        publishedAt: row.publishedAt.toISOString(),
      }),
    ),
    bookings: bookingRows.map(
      (row): BookingRecord => ({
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
        items: (itemsByBooking.get(row.id) ?? []).map((item) => ({
          id: item.id,
          bookingId: item.bookingId,
          serviceId: item.serviceId,
          durationMinutes: item.durationMinutes,
          sortOrder: item.sortOrder,
        })),
      }),
    ),
    reviews: reviewRows.map(
      (row): ReviewRecord => ({
        id: row.id,
        companyId: row.companyId,
        bookingId: row.bookingId,
        staffId: row.staffId,
        serviceId: row.serviceId,
        rating: row.rating,
        body: row.body,
        authorName: row.authorName,
        contactPhone: row.contactPhone,
        contactEmail: row.contactEmail,
        isHidden: row.isHidden,
        createdAt: row.createdAt.toISOString(),
        updatedAt: row.updatedAt.toISOString(),
      }),
    ),
    emailOutbox: outboxRows
      .filter((row) => {
        const payload = row.payload as { companyId?: string };
        return payload.companyId === companyId;
      })
      .map(
        (row): EmailOutboxRecord => ({
          id: row.id,
          type: row.type,
          toEmail: row.toEmail,
          payload: row.payload as Record<string, unknown>,
          scheduledAt: row.scheduledAt.toISOString(),
          sentAt: row.sentAt?.toISOString() ?? null,
          lastError: row.lastError,
          createdAt: row.createdAt.toISOString(),
        }),
      ),
  };

  return scopeBundleToActiveLocation(full);
}

export async function getCompanyContextId(): Promise<string> {
  try {
    const { getSession } = await import("@/lib/auth/session");
    const session = await getSession();
    if (session?.companyId) return session.companyId;
  } catch {
    // cookies() unavailable outside request context — fall through
  }
  return process.env.DEMO_COMPANY_ID ?? DEMO.companyId;
}

export async function getCompanyBundle(
  companyId?: string,
): Promise<CompanyBundle | null> {
  const id = companyId ?? (await getCompanyContextId());
  if (isMemoryMockMode()) {
    const store = getMemoryBundleById(id);
    return store ? scopeBundleToActiveLocation(structuredClone(store)) : null;
  }
  return loadPostgresBundleByCompanyId(id);
}

export async function getCompanyBundleBySlug(
  slug: string,
): Promise<CompanyBundle | null> {
  if (isMemoryMockMode()) {
    const store = getMemoryBundleBySlug(slug);
    return store ? scopeBundleToActiveLocation(structuredClone(store)) : null;
  }

  const db = getDb();
  const [companyRow] = await db
    .select()
    .from(companies)
    .where(eq(companies.slug, slug))
    .limit(1);
  if (!companyRow) return null;
  return loadPostgresBundleByCompanyId(companyRow.id);
}

export async function updateCompanyProfile(
  input: UpdateCompanyProfileInput,
): Promise<CompanyRecord> {
  const companyId = await getCompanyContextId();

  if (isMemoryMockMode()) {
    const store = getMemoryStore();
    store.company = {
      ...store.company,
      ...input,
      updatedAt: nowIso(),
    };
    return structuredClone(store.company);
  }

  const db = getDb();
  const [row] = await db
    .update(companies)
    .set({
      name: input.name,
      slug: input.slug,
      description: input.description ?? null,
      defaultLocale: input.defaultLocale,
      updatedAt: new Date(),
    })
    .where(eq(companies.id, companyId))
    .returning();
  return mapCompany(row);
}

export async function updateActiveLocation(
  input: UpdateActiveLocationInput,
): Promise<LocationRecord> {
  const companyId = await getCompanyContextId();

  if (isMemoryMockMode()) {
    const store = getMemoryStore();
    syncActiveLocationPointer(store);
    const updated: LocationRecord = {
      ...store.location,
      name: input.name,
      address: input.address ?? null,
      timezone: input.timezone,
      isActive: true,
      updatedAt: nowIso(),
    };
    store.location = updated;
    store.locations = store.locations.map((loc) =>
      loc.id === updated.id ? updated : { ...loc, isActive: false },
    );
    return structuredClone(updated);
  }

  const db = getDb();
  const [row] = await db
    .update(locations)
    .set({
      name: input.name,
      address: input.address ?? null,
      timezone: input.timezone,
      isActive: true,
      updatedAt: new Date(),
    })
    .where(
      and(eq(locations.companyId, companyId), eq(locations.isActive, true)),
    )
    .returning();
  return mapLocation(row);
}

export async function upsertLocation(
  input: UpsertLocationInput,
): Promise<LocationRecord> {
  const companyId = await getCompanyContextId();
  const makeActive = input.makeActive ?? false;

  if (isMemoryMockMode()) {
    const store = getMemoryStore();
    if (!store.locations) store.locations = [store.location];

    if (input.id) {
      const idx = store.locations.findIndex((loc) => loc.id === input.id);
      if (idx < 0) throw new Error("Location not found");
      const updated: LocationRecord = {
        ...store.locations[idx]!,
        name: input.name,
        address: input.address ?? null,
        timezone: input.timezone,
        updatedAt: nowIso(),
      };
      store.locations[idx] = updated;
      if (makeActive) {
        store.locations = store.locations.map((loc) => ({
          ...loc,
          isActive: loc.id === updated.id,
        }));
      }
      syncActiveLocationPointer(store);
      return structuredClone(
        store.locations.find((loc) => loc.id === updated.id)!,
      );
    }

    const created: LocationRecord = {
      id: newId(),
      companyId: store.company.id,
      name: input.name,
      address: input.address ?? null,
      timezone: input.timezone,
      isActive: makeActive || store.locations.length === 0,
      createdAt: nowIso(),
      updatedAt: nowIso(),
    };
    if (created.isActive) {
      store.locations = store.locations.map((loc) => ({
        ...loc,
        isActive: false,
      }));
    }
    store.locations.push(created);
    syncActiveLocationPointer(store);
    return structuredClone(created);
  }

  const db = getDb();
  if (input.id) {
    const [existing] = await db
      .select()
      .from(locations)
      .where(
        and(eq(locations.id, input.id), eq(locations.companyId, companyId)),
      )
      .limit(1);
    if (!existing) throw new Error("Location not found");

    if (makeActive) {
      await db
        .update(locations)
        .set({ isActive: false, updatedAt: new Date() })
        .where(eq(locations.companyId, companyId));
    }

    const [row] = await db
      .update(locations)
      .set({
        name: input.name,
        address: input.address ?? null,
        timezone: input.timezone,
        isActive: makeActive ? true : existing.isActive,
        updatedAt: new Date(),
      })
      .where(eq(locations.id, input.id))
      .returning();
    return mapLocation(row);
  }

  const existingCount = await db
    .select({ id: locations.id })
    .from(locations)
    .where(eq(locations.companyId, companyId));
  const shouldActivate = makeActive || existingCount.length === 0;

  if (shouldActivate) {
    await db
      .update(locations)
      .set({ isActive: false, updatedAt: new Date() })
      .where(eq(locations.companyId, companyId));
  }

  const [row] = await db
    .insert(locations)
    .values({
      companyId,
      name: input.name,
      address: input.address ?? null,
      timezone: input.timezone,
      isActive: shouldActivate,
    })
    .returning();
  return mapLocation(row);
}

export async function activateLocation(
  input: ActivateLocationInput,
): Promise<LocationRecord> {
  const companyId = await getCompanyContextId();

  if (isMemoryMockMode()) {
    const store = getMemoryStore();
    if (!store.locations) store.locations = [store.location];
    const target = store.locations.find((loc) => loc.id === input.id);
    if (!target) throw new Error("Location not found");
    store.locations = store.locations.map((loc) => ({
      ...loc,
      isActive: loc.id === input.id,
      updatedAt: loc.id === input.id ? nowIso() : loc.updatedAt,
    }));
    syncActiveLocationPointer(store);
    return structuredClone(store.location);
  }

  const db = getDb();
  const [existing] = await db
    .select()
    .from(locations)
    .where(
      and(eq(locations.id, input.id), eq(locations.companyId, companyId)),
    )
    .limit(1);
  if (!existing) throw new Error("Location not found");

  await db
    .update(locations)
    .set({ isActive: false, updatedAt: new Date() })
    .where(eq(locations.companyId, companyId));

  const [row] = await db
    .update(locations)
    .set({ isActive: true, updatedAt: new Date() })
    .where(eq(locations.id, input.id))
    .returning();
  return mapLocation(row);
}

export async function upsertCategory(
  input: UpsertCategoryInput,
): Promise<CategoryRecord> {
  const bundle = await getCompanyBundle();
  if (!bundle) throw new Error("Company not found");

  if (isMemoryMockMode()) {
    const store = getMemoryStore();
    if (input.id) {
      const idx = store.categories.findIndex((c) => c.id === input.id);
      if (idx < 0) throw new Error("Category not found");
      store.categories[idx] = {
        ...store.categories[idx],
        name: input.name,
        sortOrder: input.sortOrder,
      };
      return structuredClone(store.categories[idx]);
    }
    const created: CategoryRecord = {
      id: newId(),
      companyId: store.company.id,
      locationId: store.location.id,
      name: input.name,
      sortOrder: input.sortOrder,
    };
    store.categories.push(created);
    return structuredClone(created);
  }

  const db = getDb();
  if (input.id) {
    const [row] = await db
      .update(serviceCategories)
      .set({ name: input.name, sortOrder: input.sortOrder })
      .where(
        and(
          eq(serviceCategories.id, input.id),
          eq(serviceCategories.companyId, bundle.company.id),
        ),
      )
      .returning();
    return {
      id: row.id,
      companyId: row.companyId,
      locationId: row.locationId,
      name: row.name,
      sortOrder: row.sortOrder,
    };
  }

  const [row] = await db
    .insert(serviceCategories)
    .values({
      companyId: bundle.company.id,
      locationId: bundle.location.id,
      name: input.name,
      sortOrder: input.sortOrder,
    })
    .returning();
  return {
    id: row.id,
    companyId: row.companyId,
    locationId: row.locationId,
    name: row.name,
    sortOrder: row.sortOrder,
  };
}

export async function deleteCategory(categoryId: string): Promise<void> {
  const companyId = await getCompanyContextId();
  if (isMemoryMockMode()) {
    const store = getMemoryStore();
    store.categories = store.categories.filter((c) => c.id !== categoryId);
    for (const service of store.services) {
      if (service.categoryId === categoryId) service.categoryId = null;
    }
    return;
  }

  const db = getDb();
  await db
    .delete(serviceCategories)
    .where(
      and(
        eq(serviceCategories.id, categoryId),
        eq(serviceCategories.companyId, companyId),
      ),
    );
}

export async function upsertService(
  input: UpsertServiceInput,
): Promise<ServiceRecord> {
  const bundle = await getCompanyBundle();
  if (!bundle) throw new Error("Company not found");

  const description =
    input.description === undefined
      ? undefined
      : input.description?.trim()
        ? input.description.trim()
        : null;

  if (isMemoryMockMode()) {
    const store = getMemoryStore();
    if (input.id) {
      const idx = store.services.findIndex((s) => s.id === input.id);
      if (idx < 0) throw new Error("Service not found");
      store.services[idx] = {
        ...store.services[idx],
        categoryId: input.categoryId ?? null,
        name: input.name,
        description:
          description === undefined
            ? store.services[idx].description
            : description,
        durationMinutes: input.durationMinutes,
        priceCents: input.priceCents ?? null,
        currency: input.currency,
        isActive: input.isActive,
      };
      return structuredClone(store.services[idx]);
    }
    const created: ServiceRecord = {
      id: newId(),
      companyId: store.company.id,
      locationId: store.location.id,
      categoryId: input.categoryId ?? null,
      name: input.name,
      description: description ?? null,
      durationMinutes: input.durationMinutes,
      priceCents: input.priceCents ?? null,
      currency: input.currency,
      isActive: input.isActive,
    };
    store.services.push(created);
    return structuredClone(created);
  }

  const db = getDb();
  if (input.id) {
    const [row] = await db
      .update(services)
      .set({
        categoryId: input.categoryId ?? null,
        name: input.name,
        ...(description !== undefined ? { description } : {}),
        durationMinutes: input.durationMinutes,
        priceCents: input.priceCents ?? null,
        currency: input.currency,
        isActive: input.isActive,
      })
      .where(
        and(eq(services.id, input.id), eq(services.companyId, bundle.company.id)),
      )
      .returning();
    return {
      id: row.id,
      companyId: row.companyId,
      locationId: row.locationId,
      categoryId: row.categoryId,
      name: row.name,
      description: row.description ?? null,
      durationMinutes: row.durationMinutes,
      priceCents: row.priceCents,
      currency: row.currency,
      isActive: row.isActive,
    };
  }

  const [row] = await db
    .insert(services)
    .values({
      companyId: bundle.company.id,
      locationId: bundle.location.id,
      categoryId: input.categoryId ?? null,
      name: input.name,
      description: description ?? null,
      durationMinutes: input.durationMinutes,
      priceCents: input.priceCents ?? null,
      currency: input.currency,
      isActive: input.isActive,
    })
    .returning();
  return {
    id: row.id,
    companyId: row.companyId,
    locationId: row.locationId,
    categoryId: row.categoryId,
    name: row.name,
    description: row.description ?? null,
    durationMinutes: row.durationMinutes,
    priceCents: row.priceCents,
    currency: row.currency,
    isActive: row.isActive,
  };
}

export async function deleteService(serviceId: string): Promise<void> {
  const companyId = await getCompanyContextId();
  if (isMemoryMockMode()) {
    const store = getMemoryStore();
    store.services = store.services.filter((s) => s.id !== serviceId);
    for (const member of store.staff) {
      member.serviceIds = member.serviceIds.filter((id) => id !== serviceId);
    }
    return;
  }

  const db = getDb();
  await db
    .delete(services)
    .where(and(eq(services.id, serviceId), eq(services.companyId, companyId)));
}

export async function upsertStaffMember(
  input: UpsertStaffInput,
): Promise<StaffRecord> {
  const bundle = await getCompanyBundle();
  if (!bundle) throw new Error("Company not found");

  const photoUrl =
    input.photoUrl === undefined
      ? undefined
      : input.photoUrl?.trim()
        ? input.photoUrl.trim()
        : null;

  if (isMemoryMockMode()) {
    const store = getMemoryStore();
    if (input.id) {
      const idx = store.staff.findIndex((s) => s.id === input.id);
      if (idx < 0) throw new Error("Staff not found");
      store.staff[idx] = {
        ...store.staff[idx],
        displayName: input.displayName,
        photoUrl:
          photoUrl === undefined ? store.staff[idx].photoUrl : photoUrl,
        isActive: input.isActive,
        serviceIds: [...input.serviceIds],
      };
      return structuredClone(store.staff[idx]);
    }
    const created: StaffRecord = {
      id: newId(),
      companyId: store.company.id,
      locationId: store.location.id,
      userId: null,
      displayName: input.displayName,
      photoUrl: photoUrl ?? null,
      isActive: input.isActive,
      serviceIds: [...input.serviceIds],
    };
    store.staff.push(created);
    return structuredClone(created);
  }

  const db = getDb();
  let staffId = input.id;

  if (staffId) {
    await db
      .update(staff)
      .set({
        displayName: input.displayName,
        ...(photoUrl !== undefined ? { photoUrl } : {}),
        isActive: input.isActive,
      })
      .where(and(eq(staff.id, staffId), eq(staff.companyId, bundle.company.id)));
  } else {
    const [row] = await db
      .insert(staff)
      .values({
        companyId: bundle.company.id,
        locationId: bundle.location.id,
        displayName: input.displayName,
        photoUrl: photoUrl ?? null,
        isActive: input.isActive,
      })
      .returning();
    staffId = row.id;
  }

  await db
    .delete(staffServices)
    .where(
      and(
        eq(staffServices.staffId, staffId),
        eq(staffServices.companyId, bundle.company.id),
      ),
    );

  if (input.serviceIds.length > 0) {
    await db.insert(staffServices).values(
      input.serviceIds.map((serviceId) => ({
        staffId: staffId!,
        serviceId,
        companyId: bundle.company.id,
      })),
    );
  }

  const [fresh] = await db
    .select()
    .from(staff)
    .where(eq(staff.id, staffId!))
    .limit(1);

  return {
    id: staffId!,
    companyId: bundle.company.id,
    locationId: bundle.location.id,
    userId: fresh?.userId ?? null,
    displayName: input.displayName,
    photoUrl: fresh?.photoUrl ?? photoUrl ?? null,
    isActive: input.isActive,
    serviceIds: [...input.serviceIds],
  };
}

export async function deleteStaffMember(staffId: string): Promise<void> {
  const companyId = await getCompanyContextId();
  if (isMemoryMockMode()) {
    const store = getMemoryStore();
    store.staff = store.staff.filter((s) => s.id !== staffId);
    store.rules = store.rules.filter((r) => r.staffId !== staffId);
    store.blockouts = store.blockouts.filter((b) => b.staffId !== staffId);
    return;
  }

  const db = getDb();
  await db
    .delete(staff)
    .where(and(eq(staff.id, staffId), eq(staff.companyId, companyId)));
}

export async function replaceAvailability(input: {
  rules: AvailabilityRuleInput[];
  blockouts: AvailabilityBlockoutInput[];
}): Promise<{
  rules: AvailabilityRuleRecord[];
  blockouts: AvailabilityBlockoutRecord[];
}> {
  const bundle = await getCompanyBundle();
  if (!bundle) throw new Error("Company not found");

  if (isMemoryMockMode()) {
    const store = getMemoryStore();
    syncActiveLocationPointer(store);
    const locationId = store.location.id;
    store.rules = [
      ...store.rules.filter((rule) => rule.locationId !== locationId),
      ...input.rules.map((rule) => ({
        id: rule.id ?? newId(),
        companyId: store.company.id,
        locationId,
        staffId: rule.staffId,
        weekday: rule.weekday,
        startTime: rule.startTime,
        endTime: rule.endTime,
      })),
    ];
    store.blockouts = [
      ...store.blockouts.filter((block) => block.locationId !== locationId),
      ...input.blockouts.map((block) => ({
        id: block.id ?? newId(),
        companyId: store.company.id,
        locationId,
        staffId: block.staffId,
        date: block.date,
        isClosed: block.isClosed,
        startTime: block.startTime ?? null,
        endTime: block.endTime ?? null,
      })),
    ];
    const scoped = scopeBundleToActiveLocation(structuredClone(store));
    return {
      rules: scoped.rules,
      blockouts: scoped.blockouts,
    };
  }

  const db = getDb();
  const companyId = bundle.company.id;
  const locationId = bundle.location.id;

  await db
    .delete(availabilityRules)
    .where(
      and(
        eq(availabilityRules.companyId, companyId),
        eq(availabilityRules.locationId, locationId),
      ),
    );
  await db
    .delete(availabilityExceptions)
    .where(
      and(
        eq(availabilityExceptions.companyId, companyId),
        eq(availabilityExceptions.locationId, locationId),
      ),
    );
  if (input.rules.length > 0) {
    await db.insert(availabilityRules).values(
      input.rules.map((rule) => ({
        id: rule.id,
        companyId,
        locationId,
        staffId: rule.staffId,
        weekday: rule.weekday,
        startTime: rule.startTime,
        endTime: rule.endTime,
      })),
    );
  }

  if (input.blockouts.length > 0) {
    await db.insert(availabilityExceptions).values(
      input.blockouts.map((block) => ({
        id: block.id,
        companyId,
        locationId,
        staffId: block.staffId,
        date: block.date,
        isClosed: block.isClosed,
        startTime: block.startTime ?? null,
        endTime: block.endTime ?? null,
      })),
    );
  }

  const refreshed = await getCompanyBundle(companyId);
  return {
    rules: refreshed?.rules ?? [],
    blockouts: refreshed?.blockouts ?? [],
  };
}

/** Test helper: flip subscription status in memory-mock (no-op on postgres). */
export async function setMockSubscriptionStatus(
  status: SubscriptionRecord["status"],
  reason?: string,
): Promise<SubscriptionRecord> {
  if (!isMemoryMockMode()) {
    throw new Error("setMockSubscriptionStatus only works in memory-mock mode");
  }
  const store = getMemoryStore();
  store.subscription.status = status;
  if (status === "suspended") {
    store.subscription.suspendReason = reason ?? "Trial ended (mock).";
  }
  if (status === "access_denied") {
    store.subscription.accessDeniedReason = reason ?? "Access denied (mock).";
  }
  return structuredClone(store.subscription);
}

export function describeDataMode() {
  return {
    mode: getDataSourceMode(),
    note: isMemoryMockMode()
      ? "DATABASE_URL unset — using in-memory demo company (not for production)."
      : "Using Postgres via DATABASE_URL (Neon/local).",
  };
}

/** Create a trial company and attach the user as company_owner. */
export async function onboardOwnerCompany(
  userId: string,
  input: OnboardCompanyInput,
): Promise<CompanyRecord> {
  const companyId = newId();
  const locationId = newId();
  const subscriptionId = newId();
  const consentId = newId();
  const membershipId = newId();
  const trialEndsAt = addDaysIso(TRIAL_DAYS);
  const description = input.description?.trim() ? input.description.trim() : null;
  const now = nowIso();
  const locationLabel = mainLocationName(input.defaultLocale);
  const consentBody =
    getMessages(input.defaultLocale as AppLocale).consent.defaultBody ??
    DEFAULT_CONSENT_BODY_EN;

  if (isMemoryMockMode()) {
    const existing = listMemoryBundles().find((b) => b.company.slug === input.slug);
    if (existing) throw new Error(`Slug already in use: ${input.slug}`);

    const registry = getMemoryRegistry();
    const alreadyOwner = registry.memberships.some(
      (m) => m.userId === userId && m.companyId && m.role === "company_owner",
    );
    if (alreadyOwner) {
      throw new Error("You already own a company");
    }

    upsertMemoryBundle({
      company: {
        id: companyId,
        name: input.name,
        slug: input.slug,
        description,
        defaultLocale: input.defaultLocale,
        isActive: true,
        createdAt: now,
        updatedAt: now,
      },
      location: {
        id: locationId,
        companyId,
        name: locationLabel,
        address: null,
        timezone: "Europe/Kyiv",
        isActive: true,
        createdAt: now,
        updatedAt: now,
      },
      locations: [
        {
          id: locationId,
          companyId,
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
        id: subscriptionId,
        companyId,
        plan: "trial",
        status: "trial",
        trialEndsAt,
        currentPeriodEnd: trialEndsAt,
        suspendReason: null,
        accessDeniedReason: null,
      },
      consentTexts: [
        {
          id: consentId,
          companyId,
          version: "v1",
          locale: input.defaultLocale,
          body: consentBody,
          publishedAt: now,
        },
      ],
      bookings: [],
      reviews: [],
      emailOutbox: [],
    });

    registry.memberships.push({
      id: membershipId,
      userId,
      companyId,
      role: "company_owner",
      createdAt: now,
    });

    return {
      id: companyId,
      name: input.name,
      slug: input.slug,
      description,
      defaultLocale: input.defaultLocale,
      isActive: true,
      createdAt: now,
      updatedAt: now,
    };
  }

  const db = getDb();
  const [slugHit] = await db
    .select({ id: companies.id })
    .from(companies)
    .where(eq(companies.slug, input.slug))
    .limit(1);
  if (slugHit) throw new Error(`Slug already in use: ${input.slug}`);

  const existingMemberships = await db
    .select()
    .from(memberships)
    .where(eq(memberships.userId, userId));
  if (
    existingMemberships.some(
      (m) => m.companyId && m.role === "company_owner",
    )
  ) {
    throw new Error("You already own a company");
  }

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
      name: locationLabel,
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
      body: consentBody,
    });
    await tx.insert(memberships).values({
      id: membershipId,
      userId,
      companyId,
      role: "company_owner",
    });
  });

  return {
    id: companyId,
    name: input.name,
    slug: input.slug,
    description,
    defaultLocale: input.defaultLocale,
    isActive: true,
    createdAt: now,
    updatedAt: now,
  };
}
