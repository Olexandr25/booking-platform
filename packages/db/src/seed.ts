/**
 * Seed a demo company into Postgres (Neon or local).
 *
 * Prerequisites: schema applied (`pnpm db:migrate` or `pnpm db:push`).
 *
 *   pnpm db:seed
 *   # or: DATABASE_URL=postgres://... pnpm --filter @booking/db seed
 *
 * Creates slug `demo-salon` (18-day trial), services, staff, hours, and:
 *   - ops@example.com / password123 (platform)
 *   - owner@demo-salon.test / password123 (company)
 *
 * Without DATABASE_URL the web app uses an in-memory mock instead — see README.
 * Re-running seed is idempotent (`onConflictDoNothing`).
 */
import { randomBytes, scrypt } from "node:crypto";
import { promisify } from "node:util";
import { createDb, TRIAL_DAYS } from "./index";
import { loadDbEnv } from "./load-env";
import {
  availabilityExceptions,
  availabilityRules,
  companies,
  consentTexts,
  locations,
  memberships,
  serviceCategories,
  services,
  staff,
  staffServices,
  subscriptions,
  users,
} from "./schema";

loadDbEnv();

const scryptAsync = promisify(scrypt);

async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const derived = (await scryptAsync(password, salt, 64)) as Buffer;
  return `scrypt$${salt.toString("hex")}$${derived.toString("hex")}`;
}

const IDS = {
  company: "11111111-1111-4111-8111-111111111111",
  location: "22222222-2222-4222-8222-222222222222",
  locationSecondary: "22222222-2222-4222-8222-222222222223",
  categoryCut: "33333333-3333-4333-8333-333333333301",
  categoryColor: "33333333-3333-4333-8333-333333333302",
  serviceHaircut: "44444444-4444-4444-8444-444444444401",
  serviceBeard: "44444444-4444-4444-8444-444444444402",
  serviceColor: "44444444-4444-4444-8444-444444444403",
  staffAlex: "55555555-5555-4555-8555-555555555501",
  staffSam: "55555555-5555-4555-8555-555555555502",
  subscription: "66666666-6666-4666-8666-666666666666",
  consent: "99999999-9999-4999-8999-999999999901",
  platformUser: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa1",
  companyOwner: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaa2",
} as const;

async function main() {
  if (!process.env.DATABASE_URL) {
    console.error(
      "DATABASE_URL is required for seeding. For local UI without Postgres, omit it and use memory-mock mode.",
    );
    process.exit(1);
  }

  const db = createDb();
  const trialEnds = new Date();
  trialEnds.setUTCDate(trialEnds.getUTCDate() + TRIAL_DAYS);

  await db
    .insert(companies)
    .values({
      id: IDS.company,
      name: "Demo Salon",
      slug: "demo-salon",
      description: "Demo booking company for product walkthroughs.",
      defaultLocale: "en",
      isActive: true,
    })
    .onConflictDoNothing();

  await db
    .insert(locations)
    .values([
      {
        id: IDS.location,
        companyId: IDS.company,
        name: "Main studio",
        address: "1 Demo Street, Kyiv",
        timezone: "Europe/Kyiv",
        isActive: true,
      },
      {
        id: IDS.locationSecondary,
        companyId: IDS.company,
        name: "Podil studio",
        address: "12 Sahaydachnoho St, Kyiv",
        timezone: "Europe/Kyiv",
        isActive: false,
      },
    ])
    .onConflictDoNothing();

  await db
    .insert(subscriptions)
    .values({
      id: IDS.subscription,
      companyId: IDS.company,
      plan: "trial",
      status: "trial",
      trialEndsAt: trialEnds,
      currentPeriodEnd: trialEnds,
    })
    .onConflictDoNothing();

  await db
    .insert(serviceCategories)
    .values([
      {
        id: IDS.categoryCut,
        companyId: IDS.company,
        locationId: IDS.location,
        name: "Cuts",
        sortOrder: 0,
      },
      {
        id: IDS.categoryColor,
        companyId: IDS.company,
        locationId: IDS.location,
        name: "Color",
        sortOrder: 1,
      },
    ])
    .onConflictDoNothing();

  await db
    .insert(services)
    .values([
      {
        id: IDS.serviceHaircut,
        companyId: IDS.company,
        locationId: IDS.location,
        categoryId: IDS.categoryCut,
        name: "Haircut",
        description: "Classic cut and finish.",
        durationMinutes: 45,
        priceCents: 2500,
      },
      {
        id: IDS.serviceBeard,
        companyId: IDS.company,
        locationId: IDS.location,
        categoryId: IDS.categoryCut,
        name: "Beard trim",
        description: "Shape and tidy the beard.",
        durationMinutes: 20,
        priceCents: 1200,
      },
      {
        id: IDS.serviceColor,
        companyId: IDS.company,
        locationId: IDS.location,
        categoryId: IDS.categoryColor,
        name: "Root touch-up",
        description: "Refresh root color.",
        durationMinutes: 90,
        priceCents: 5500,
      },
    ])
    .onConflictDoNothing();

  await db
    .insert(staff)
    .values([
      {
        id: IDS.staffAlex,
        companyId: IDS.company,
        locationId: IDS.location,
        displayName: "Alex",
        photoUrl: null,
      },
      {
        id: IDS.staffSam,
        companyId: IDS.company,
        locationId: IDS.location,
        displayName: "Sam",
        photoUrl: null,
      },
    ])
    .onConflictDoNothing();

  await db
    .insert(staffServices)
    .values([
      {
        staffId: IDS.staffAlex,
        serviceId: IDS.serviceHaircut,
        companyId: IDS.company,
      },
      {
        staffId: IDS.staffAlex,
        serviceId: IDS.serviceBeard,
        companyId: IDS.company,
      },
      {
        staffId: IDS.staffSam,
        serviceId: IDS.serviceHaircut,
        companyId: IDS.company,
      },
      {
        staffId: IDS.staffSam,
        serviceId: IDS.serviceBeard,
        companyId: IDS.company,
      },
      {
        staffId: IDS.staffSam,
        serviceId: IDS.serviceColor,
        companyId: IDS.company,
      },
    ])
    .onConflictDoNothing();

  await db.insert(availabilityRules).values([
    ...([1, 2, 3, 4, 5] as const).map((weekday) => ({
      companyId: IDS.company,
      locationId: IDS.location,
      staffId: IDS.staffAlex,
      weekday,
      startTime: "09:00" as const,
      endTime: "17:00" as const,
    })),
    ...([1, 2, 3, 4, 5] as const).map((weekday) => ({
      companyId: IDS.company,
      locationId: IDS.location,
      staffId: IDS.staffSam,
      weekday,
      startTime: "10:00" as const,
      endTime: "18:00" as const,
    })),
  ]);

  await db
    .insert(consentTexts)
    .values({
      id: IDS.consent,
      companyId: IDS.company,
      version: "v1",
      locale: "en",
      body: "I agree to the processing of my contact details for this booking and related reminders (GDPR).",
    })
    .onConflictDoNothing();

  const blockDate = new Date();
  blockDate.setUTCDate(blockDate.getUTCDate() + 7);
  await db
    .insert(availabilityExceptions)
    .values({
      companyId: IDS.company,
      locationId: IDS.location,
      staffId: IDS.staffSam,
      date: blockDate.toISOString().slice(0, 10),
      isClosed: true,
    })
    .onConflictDoNothing();

  const passwordHash = await hashPassword("password123");
  await db
    .insert(users)
    .values([
      {
        id: IDS.platformUser,
        email: "ops@example.com",
        name: "Platform Ops",
        passwordHash,
      },
      {
        id: IDS.companyOwner,
        email: "owner@demo-salon.test",
        name: "Demo Owner",
        passwordHash,
      },
    ])
    .onConflictDoNothing();

  await db
    .insert(memberships)
    .values([
      {
        id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb1",
        userId: IDS.platformUser,
        companyId: null,
        role: "platform_owner",
      },
      {
        id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb2",
        userId: IDS.companyOwner,
        companyId: IDS.company,
        role: "company_owner",
      },
    ])
    .onConflictDoNothing();

  console.log("Seeded demo company slug=demo-salon id=%s", IDS.company);
  console.log("Trial ends (UTC): %s", trialEnds.toISOString());
  console.log(
    "Demo users: ops@example.com / owner@demo-salon.test (password123)",
  );
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
