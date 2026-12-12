import {
  formatYmdInTimeZone,
  zonedLocalToUtc,
} from "@/lib/booking/timezone";
import { DEMO, DEMO_SLUG } from "./demo-ids";
import type {
  MembershipRecord,
  MagicLinkRecord,
  UserRecord,
} from "./auth-types";
import type { BookingRecord, CompanyBundle, InvitationRecord } from "./types";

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
      description: "Demo booking company for product walkthroughs.",
      defaultLocale: "en",
      isActive: true,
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
    locations: [
      {
        id: DEMO.locationId,
        companyId: DEMO.companyId,
        name: "Main studio",
        address: "1 Demo Street, Kyiv",
        timezone: "Europe/Kyiv",
        isActive: true,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: DEMO.locationSecondaryId,
        companyId: DEMO.companyId,
        name: "Podil studio",
        address: "12 Sahaydachnoho St, Kyiv",
        timezone: "Europe/Kyiv",
        isActive: false,
        createdAt: now,
        updatedAt: now,
      },
    ],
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
        description: "Classic cut and finish.",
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
        description: "Shape and tidy the beard.",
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
        description: "Refresh root color.",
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
        userId: null,
        displayName: "Alex",
        photoUrl: null,
        isActive: true,
        serviceIds: [DEMO.serviceHaircutId, DEMO.serviceBeardId],
      },
      {
        id: DEMO.staffSamId,
        companyId: DEMO.companyId,
        locationId: DEMO.locationId,
        userId: null,
        displayName: "Sam",
        photoUrl: null,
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
        body: "I agree to the processing of my contact details for this booking and related reminders (GDPR).", // default template; UI localizes via i18n
        publishedAt: now,
      },
    ],
    bookings: createDemoBookings(now),
    reviews: [],
    emailOutbox: [],
  };
}

/** Sample day-board bookings in Europe/Kyiv wall time for today. */
function createDemoBookings(now: string): BookingRecord[] {
  const today = formatYmdInTimeZone(new Date(), "Europe/Kyiv");
  const mk = (
    id: string,
    itemId: string,
    staffId: string,
    hmStart: string,
    durationMinutes: number,
    status: BookingRecord["status"],
    contact: { name: string; phone: string; email: string },
    serviceId: string,
  ): BookingRecord => {
    const startsAt = zonedLocalToUtc(today, hmStart, "Europe/Kyiv");
    const endsAt = new Date(startsAt.getTime() + durationMinutes * 60_000);
    return {
      id,
      companyId: DEMO.companyId,
      locationId: DEMO.locationId,
      staffId,
      contactName: contact.name,
      contactPhone: contact.phone,
      contactEmail: contact.email,
      status,
      startsAt: startsAt.toISOString(),
      endsAt: endsAt.toISOString(),
      idempotencyKey: `demo-${id}`,
      cancelTokenHash: null,
      createdAt: now,
      updatedAt: now,
      items: [
        {
          id: itemId,
          bookingId: id,
          serviceId,
          durationMinutes,
          sortOrder: 0,
        },
      ],
    };
  };

  return [
    mk(
      "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa01",
      "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaab01",
      DEMO.staffAlexId,
      "10:00",
      45,
      "confirmed",
      {
        name: "Olena Koval",
        phone: "+380501112233",
        email: "olena@example.com",
      },
      DEMO.serviceHaircutId,
    ),
    mk(
      "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa02",
      "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaab02",
      DEMO.staffSamId,
      "11:30",
      20,
      "pending",
      {
        name: "Marco Rossi",
        phone: "+380671234567",
        email: "marco@example.com",
      },
      DEMO.serviceBeardId,
    ),
    mk(
      "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa03",
      "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaab03",
      DEMO.staffAlexId,
      "14:00",
      45,
      "confirmed",
      {
        name: "Olena Koval",
        phone: "+380501112233",
        email: "olena@example.com",
      },
      DEMO.serviceHaircutId,
    ),
    mk(
      "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa04",
      "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaab04",
      DEMO.staffSamId,
      "09:00",
      20,
      "completed",
      {
        name: "Olena Koval",
        phone: "+380501112233",
        email: "olena@example.com",
      },
      DEMO.serviceBeardId,
    ),
  ];
}

export type MemoryRegistry = {
  companiesById: Record<string, CompanyBundle>;
  invitations: InvitationRecord[];
  users: UserRecord[];
  memberships: MembershipRecord[];
  magicLinks: MagicLinkRecord[];
};

declare global {
  // eslint-disable-next-line no-var
  var __bookingMemoryRegistry: MemoryRegistry | undefined;
}

/** Demo password for memory-mock: `password123` (scrypt hash filled at boot). */
export const DEMO_AUTH = {
  platformUserId: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1",
  companyOwnerId: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa2",
  platformEmail: "ops@example.com",
  companyOwnerEmail: "owner@demo-salon.test",
  passwordPlain: "password123",
} as const;

function createRegistry(): MemoryRegistry {
  const demo = createDemoBundle();
  return {
    companiesById: { [demo.company.id]: demo },
    invitations: [],
    users: [],
    memberships: [],
    magicLinks: [],
  };
}

/** Lazily seed demo users once password hashing is available. */
export async function ensureDemoAuthSeeded(
  hashPassword: (password: string) => Promise<string>,
): Promise<void> {
  const registry = getMemoryRegistry();
  if (registry.users.some((u) => u.id === DEMO_AUTH.platformUserId)) {
    return;
  }

  const now = new Date().toISOString();
  const passwordHash = await hashPassword(DEMO_AUTH.passwordPlain);

  registry.users.push(
    {
      id: DEMO_AUTH.platformUserId,
      email: DEMO_AUTH.platformEmail,
      name: "Platform Ops",
      passwordHash,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: DEMO_AUTH.companyOwnerId,
      email: DEMO_AUTH.companyOwnerEmail,
      name: "Demo Owner",
      passwordHash,
      createdAt: now,
      updatedAt: now,
    },
  );

  registry.memberships.push(
    {
      id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb1",
      userId: DEMO_AUTH.platformUserId,
      companyId: null,
      role: "platform_owner",
      createdAt: now,
    },
    {
      id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb2",
      userId: DEMO_AUTH.companyOwnerId,
      companyId: DEMO.companyId,
      role: "company_owner",
      createdAt: now,
    },
  );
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
