import { createDb } from "@booking/db";
import { emailOutbox } from "@booking/db/schema";
import { and, asc, eq, isNull, lte } from "drizzle-orm";
import { renderOutboxEmail, sendEmail } from "@/lib/email/send";
import {
  getMemoryBundleById,
  listMemoryBundles,
  upsertMemoryBundle,
} from "./memory-store";
import { isMemoryMockMode } from "./mode";
import type { EmailOutboxRecord } from "./types";

function newId(): string {
  return crypto.randomUUID();
}

function nowIso(): string {
  return new Date().toISOString();
}

export type EnqueueEmailInput = {
  type: string;
  toEmail: string;
  payload: Record<string, unknown>;
  scheduledAt?: string;
  companyId?: string | null;
};

export async function enqueueEmail(
  input: EnqueueEmailInput,
): Promise<EmailOutboxRecord> {
  const record: EmailOutboxRecord = {
    id: newId(),
    type: input.type,
    toEmail: input.toEmail.toLowerCase(),
    payload: input.payload,
    scheduledAt: input.scheduledAt ?? nowIso(),
    sentAt: null,
    lastError: null,
    createdAt: nowIso(),
  };

  if (isMemoryMockMode()) {
    const companyId =
      input.companyId ??
      (typeof input.payload.companyId === "string"
        ? input.payload.companyId
        : null);
    if (companyId) {
      const bundle = getMemoryBundleById(companyId);
      if (bundle) {
        bundle.emailOutbox.push(structuredClone(record));
        upsertMemoryBundle(bundle);
        return structuredClone(record);
      }
    }
    // Fall back: attach to first company so drain can find it in memory mode.
    const bundles = listMemoryBundles();
    const target = bundles[0];
    if (target) {
      target.emailOutbox.push(structuredClone(record));
      upsertMemoryBundle(target);
    }
    return structuredClone(record);
  }

  const db = createDb();
  await db.insert(emailOutbox).values({
    id: record.id,
    type: record.type,
    toEmail: record.toEmail,
    payload: record.payload,
    scheduledAt: new Date(record.scheduledAt),
  });
  return record;
}

function listDueMemory(now: Date): EmailOutboxRecord[] {
  const due: EmailOutboxRecord[] = [];
  for (const bundle of listMemoryBundles()) {
    for (const row of bundle.emailOutbox) {
      if (row.sentAt) continue;
      if (new Date(row.scheduledAt).getTime() > now.getTime()) continue;
      due.push({ ...row, payload: { ...row.payload, _bundleCompanyId: bundle.company.id } });
    }
  }
  return due.sort(
    (a, b) =>
      new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime(),
  );
}

function markMemorySent(
  id: string,
  update: { sentAt?: string; lastError?: string | null },
): void {
  for (const bundle of listMemoryBundles()) {
    const row = bundle.emailOutbox.find((r) => r.id === id);
    if (!row) continue;
    if (update.sentAt !== undefined) row.sentAt = update.sentAt;
    if (update.lastError !== undefined) row.lastError = update.lastError;
    upsertMemoryBundle(bundle);
    return;
  }
}

export type DrainResult = {
  processed: number;
  sent: number;
  failed: number;
  skipped: number;
};

export async function drainEmailOutbox(limit = 50): Promise<DrainResult> {
  const now = new Date();
  let processed = 0;
  let sent = 0;
  let failed = 0;
  let skipped = 0;

  if (isMemoryMockMode()) {
    const due = listDueMemory(now).slice(0, limit);
    for (const row of due) {
      processed += 1;
      const rendered = renderOutboxEmail(row.type, row.payload);
      const result = await sendEmail({
        to: row.toEmail,
        subject: rendered.subject,
        text: rendered.text,
      });
      if (result.ok) {
        markMemorySent(row.id, { sentAt: nowIso(), lastError: null });
        sent += 1;
      } else {
        markMemorySent(row.id, { lastError: result.error });
        failed += 1;
      }
    }
    return { processed, sent, failed, skipped };
  }

  const db = createDb();
  const due = await db
    .select()
    .from(emailOutbox)
    .where(
      and(isNull(emailOutbox.sentAt), lte(emailOutbox.scheduledAt, now)),
    )
    .orderBy(asc(emailOutbox.scheduledAt))
    .limit(limit);

  for (const row of due) {
    processed += 1;
    const payload = (row.payload ?? {}) as Record<string, unknown>;
    const rendered = renderOutboxEmail(row.type, payload);
    const result = await sendEmail({
      to: row.toEmail,
      subject: rendered.subject,
      text: rendered.text,
    });

    if (result.ok) {
      await db
        .update(emailOutbox)
        .set({ sentAt: now, lastError: null })
        .where(eq(emailOutbox.id, row.id));
      sent += 1;
    } else {
      await db
        .update(emailOutbox)
        .set({ lastError: result.error })
        .where(eq(emailOutbox.id, row.id));
      failed += 1;
    }
  }

  skipped = Math.max(0, processed - sent - failed);
  return { processed, sent, failed, skipped };
}
