import { jsonError, jsonOk } from "@/lib/api/http";
import { drainEmailOutbox } from "@/lib/data/email-outbox";
import { autoSuspendExpiredSubscriptions } from "@/lib/data/subscription-jobs";

function authorize(request: Request): boolean {
  const cronSecret = process.env.CRON_SECRET;
  if (!cronSecret) return true; // open in local/memory-mock; lock with CRON_SECRET in prod

  const auth = request.headers.get("authorization");
  if (auth === `Bearer ${cronSecret}`) return true;

  const header = request.headers.get("x-cron-secret");
  if (header === cronSecret) return true;

  return false;
}

/**
 * Vercel Cron / manual drain: auto-suspend expired subs, then send due outbox rows.
 * Resend when RESEND_API_KEY is set; otherwise logs emails.
 */
export async function GET(request: Request) {
  if (!authorize(request)) {
    return jsonError("unauthorized", "Invalid cron credentials", 401);
  }

  const suspend = await autoSuspendExpiredSubscriptions();
  const drain = await drainEmailOutbox(50);

  return jsonOk({
    ok: true,
    autoSuspend: suspend,
    outbox: drain,
  });
}

export async function POST(request: Request) {
  return GET(request);
}
