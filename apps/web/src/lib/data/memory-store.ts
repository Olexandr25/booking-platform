import { DEMO, DEMO_SLUG } from "./demo-ids";
import type { CompanyBundle, InvitationRecord } from "./types";

function isoDaysFromNow(days: number): string {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString();
}

export function createDemoBundle(): CompanyBundle {
  const now = new Date().toISOString();
  return {
    company: {
      id: DEMO.companyId,
      name: "Demo Salon",
      slug: DEMO_SLUG,
      defaultLocale: "en",
      createdAt: now,
      updatedAt: now,
    },
    location: {
      id: DEMO.locationId,
      companyId: DEMO.companyId,
      name: "Main studio",
      address: "1 Demo Street, Kyiv",
      timezone: "Europe/Kyiv",
      isActive: true,
      createdAt: now,
      updatedAt: now,
    },
    categories: [
      {
        id: DEMO.categoryCutId,
        companyId: DEMO.companyId,
        locationId: DEMO.locationId,
        name: "Cuts",
        sortOrder: 0,
      },
      {
        id: DEMO.categoryColorId,
        companyId: DEMO.companyId,
        locationId: DEMO.locationId,
        name: "Color",
        sortOrder: 1,
      },
    ],
    services: [
      {
        id: DEMO.serviceHaircutId,
        companyId: DEMO.companyId,
        locationId: DEMO.locationId,
        categoryId: DEMO.categoryCutId,
        name: "Haircut",
        durationMinutes: 45,
        priceCents: 2500,
        currency: "EUR",
        isActive: true,
      },
      {
        id: DEMO.serviceBeardId,
        companyId: DEMO.companyId,
        locationId: DEMO.locationId,
        categoryId: DEMO.categoryCutId,
        name: "Beard trim",
        durationMinutes: 20,
        priceCents: 1200,
        currency: "EUR",
        isActive: true,
      },
      {
        id: DEMO.serviceColorId,
        companyId: DEMO.companyId,
        locationId: DEMO.locationId,
        categoryId: DEMO.categoryColorId,
        name: "Root touch-up",
        durationMinutes: 90,
        priceCents: 5500,
        currency: "EUR",
        isActive: true,
      },
    ],
    staff: [
      {
        id: DEMO.staffAlexId,
        companyId: DEMO.companyId,
        locationId: DEMO.locationId,
        displayName: "Alex",
        isActive: true,
        serviceIds: [DEMO.serviceHaircutId, DEMO.serviceBeardId],
      },
      {
        id: DEMO.staffSamId,
        companyId: DEMO.companyId,
        locationId: DEMO.locationId,
        displayName: "Sam",
        isActive: true,
        serviceIds: [
          DEMO.serviceHaircutId,
          DEMO.serviceBeardId,
          DEMO.serviceColorId,
        ],
      },
    ],
    rules: [
      ...([1, 2, 3, 4, 5] as const).map((weekday, index) => ({
        id: [
          DEMO.ruleAlexMonId,
          DEMO.ruleAlexTueId,
          DEMO.ruleAlexWedId,
          DEMO.ruleAlexThuId,
          DEMO.ruleAlexFriId,
        ][index]!,
        companyId: DEMO.companyId,
        locationId: DEMO.locationId,
        staffId: DEMO.staffAlexId,
        weekday,
        startTime: "09:00",
        endTime: "17:00",
      })),
      ...([1, 2, 3, 4, 5] as const).map((weekday, index) => ({
        id: [
          DEMO.ruleSamMonId,
          DEMO.ruleSamTueId,
          DEMO.ruleSamWedId,
          DEMO.ruleSamThuId,
          DEMO.ruleSamFriId,
        ][index]!,
        companyId: DEMO.companyId,
        locationId: DEMO.locationId,
        staffId: DEMO.staffSamId,
        weekday,
        startTime: "10:00",
        endTime: "18:00",
      })),
    ],
    blockouts: [
      {
        id: DEMO.blockoutSamId,
        companyId: DEMO.companyId,
        locationId: DEMO.locationId,
        staffId: DEMO.staffSamId,
        date: isoDaysFromNow(7).slice(0, 10),
        isClosed: true,
        startTime: null,
        endTime: null,
      },
    ],
    subscription: {
      id: DEMO.subscriptionId,
      companyId: DEMO.companyId,
      plan: "trial",
      status: "trial",
      trialEndsAt: isoDaysFromNow(18),
      currentPeriodEnd: isoDaysFromNow(18),
      suspendReason: null,
      accessDeniedReason: null,
    },
    consentTexts: [
      {
        id: DEMO.consentTextId,
        companyId: DEMO.companyId,
        version: "v1",
        locale: "en",
        body: "I agree to the processing of my contact details for this booking and related reminders (GDPR).",
        publishedAt: now,
      },
    ],
    bookings: [],
    emailOutbox: [],
  };
}

export type MemoryRegistry = {
  companiesById: Record<string, CompanyBundle>;
  invitations: InvitationRecord[];
};

declare global {
  // eslint-disable-next-line no-var
  var __bookingMemoryRegistry: MemoryRegistry | undefined;
}

function createRegistry(): MemoryRegistry {
  const demo = createDemoBundle();
  return {
    companiesById: { [demo.company.id]: demo },
    invitations: [],
  };
}

export function getMemoryRegistry(): MemoryRegistry {
  if (!globalThis.__bookingMemoryRegistry) {
    globalThis.__bookingMemoryRegistry = createRegistry();
  }
  return globalThis.__bookingMemoryRegistry;
}

/** Active company context for /app APIs (demo by default). */
export function getMemoryStore(): CompanyBundle {
  const registry = getMemoryRegistry();
  const id = process.env.DEMO_COMPANY_ID ?? DEMO.companyId;
  const bundle = registry.companiesById[id];
  if (!bundle) {
    throw new Error(`memory-mock company not found: ${id}`);
  }
  return bundle;
}

export function getMemoryBundleBySlug(slug: string): CompanyBundle | null {
  const registry = getMemoryRegistry();
  return (
    Object.values(registry.companiesById).find((b) => b.company.slug === slug) ??
    null
  );
}

export function getMemoryBundleById(id: string): CompanyBundle | null {
  return getMemoryRegistry().companiesById[id] ?? null;
}

export function upsertMemoryBundle(bundle: CompanyBundle): void {
  getMemoryRegistry().companiesById[bundle.company.id] = bundle;
}

export function listMemoryBundles(): CompanyBundle[] {
  return Object.values(getMemoryRegistry().companiesById);
}

export function resetMemoryStore(): CompanyBundle {
  globalThis.__bookingMemoryRegistry = createRegistry();
  return getMemoryStore();
}

export function cloneBundle(bundle: CompanyBundle): CompanyBundle {
  return structuredClone(bundle);
}
