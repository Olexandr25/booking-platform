import { createDb } from "@booking/db";
import { companies, subscriptions } from "@booking/db/schema";
import { eq, inArray } from "drizzle-orm";
import { enqueueEmail } from "./email-outbox";
import { listMemoryBundles, upsertMemoryBundle } from "./memory-store";
import { isMemoryMockMode } from "./mode";

const DEFAULT_REASON =
  "Subscription period ended. New online bookings are paused; existing appointments stay.";

export type AutoSuspendResult = {
  scanned: number;
  suspended: number;
  companyIds: string[];
};

function effectiveEndDate(sub: {
  currentPeriodEnd: string | Date | null;
  trialEndsAt: string | Date | null;
}): Date | null {
  const raw = sub.currentPeriodEnd ?? sub.trialEndsAt;
  if (!raw) return null;
  return raw instanceof Date ? raw : new Date(raw);
}

/**
 * After end date (currentPeriodEnd / trialEndsAt), move trial|active → suspended.
 * Does NOT cancel existing future bookings — gate blocks new creates only.
 */
export async function autoSuspendExpiredSubscriptions(
  now = new Date(),
): Promise<AutoSuspendResult> {
  const companyIds: string[] = [];
  let scanned = 0;

  if (isMemoryMockMode()) {
    for (const bundle of listMemoryBundles()) {
      scanned += 1;
      const { subscription } = bundle;
      if (
        subscription.status !== "trial" &&
        subscription.status !== "active"
      ) {
        continue;
      }

      const end = effectiveEndDate(subscription);
      if (!end || end.getTime() > now.getTime()) continue;

      bundle.subscription = {
        ...subscription,
        status: "suspended",
        suspendReason: subscription.suspendReason?.trim() || DEFAULT_REASON,
      };
      upsertMemoryBundle(bundle);
      companyIds.push(bundle.company.id);

      await enqueueEmail({
        type: "subscription.suspended",
        toEmail: `owner@${bundle.company.slug}.local`,
        companyId: bundle.company.id,
        payload: {
          companyId: bundle.company.id,
          companySlug: bundle.company.slug,
          reason: bundle.subscription.suspendReason,
        },
      });
    }

    return { scanned, suspended: companyIds.length, companyIds };
  }

  const db = createDb();
  const rows = await db
    .select({
      subscription: subscriptions,
      company: companies,
    })
    .from(subscriptions)
    .innerJoin(companies, eq(companies.id, subscriptions.companyId))
    .where(inArray(subscriptions.status, ["trial", "active"]));

  scanned = rows.length;

  for (const row of rows) {
    const end = effectiveEndDate(row.subscription);
    if (!end || end.getTime() > now.getTime()) continue;

    const reason = row.subscription.suspendReason?.trim() || DEFAULT_REASON;

    await db
      .update(subscriptions)
      .set({
        status: "suspended",
        suspendReason: reason,
        updatedAt: now,
      })
      .where(eq(subscriptions.id, row.subscription.id));

    companyIds.push(row.company.id);

    await enqueueEmail({
      type: "subscription.suspended",
      toEmail: `owner@${row.company.slug}.local`,
      companyId: row.company.id,
      payload: {
        companyId: row.company.id,
        companySlug: row.company.slug,
        reason,
      },
    });
  }

  return { scanned, suspended: companyIds.length, companyIds };
}
