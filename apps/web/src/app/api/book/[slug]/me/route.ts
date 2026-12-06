import {
  clientBookingsLookupSchema,
  clientCancelBookingInputSchema,
} from "@booking/domain";
import { ZodError } from "zod";
import { fromZodError, jsonError, jsonOk, readJson } from "@/lib/api/http";
import { getSession } from "@/lib/auth/session";
import {
  cancelClientBooking,
  listClientBookings,
} from "@/lib/data/booking-repo";

/**
 * Client “my bookings”: upcoming + past by phone/email lookup or session email.
 */
export async function GET(
  request: Request,
  context: { params: Promise<{ slug: string }> },
) {
  const { slug } = await context.params;

  try {
    const url = new URL(request.url);
    const session = await getSession();
    const lookup = clientBookingsLookupSchema.parse({
      phone: url.searchParams.get("phone") || undefined,
      email:
        url.searchParams.get("email") ||
        session?.email ||
        undefined,
    });

    const result = await listClientBookings({ slug, lookup });
    if (!result.ok) {
      return jsonError(result.code, result.message, result.status);
    }

    return jsonOk({
      ok: true,
      lookup: {
        phone: lookup.phone ?? null,
        email: lookup.email ?? null,
        fromSession: Boolean(session?.email && !url.searchParams.get("email")),
      },
      upcoming: result.upcoming,
      past: result.past,
    });
  } catch (error) {
    if (error instanceof ZodError) return fromZodError(error);
    return jsonError("client_bookings_failed", (error as Error).message, 500);
  }
}

/** Cancel own booking (no time limit). Body: bookingId + phone/email. */
export async function POST(
  request: Request,
  context: { params: Promise<{ slug: string }> },
) {
  const { slug } = await context.params;

  try {
    const body = await readJson<unknown>(request);
    const session = await getSession();
    const raw = body as Record<string, unknown>;
    const input = clientCancelBookingInputSchema.parse({
      ...raw,
      email: raw.email ?? session?.email,
    });

    if (!input.phone && !input.email) {
      return jsonError(
        "lookup_required",
        "phone or email is required to cancel",
        400,
      );
    }

    const result = await cancelClientBooking({ ...input, slug });
    if (!result.ok) {
      return jsonError(result.code, result.message, result.status);
    }
    return jsonOk({ ok: true, booking: result.booking });
  } catch (error) {
    if (error instanceof ZodError) return fromZodError(error);
    return jsonError("client_cancel_failed", (error as Error).message, 500);
  }
}
