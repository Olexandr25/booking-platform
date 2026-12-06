import { createBookingInputSchema } from "@booking/domain";
import { ZodError } from "zod";
import { fromZodError, jsonError, jsonOk, readJson } from "@/lib/api/http";
import { createBooking } from "@/lib/data/booking-repo";

/**
 * Persist booking (memory-mock or Drizzle) with subscription gate + anti-overbook.
 * Enqueues booking.confirmed email outbox row (drain stub — no SMS).
 */
export async function POST(
  request: Request,
  context: { params: Promise<{ slug: string }> },
) {
  const { slug } = await context.params;

  try {
    const body = await readJson<unknown>(request);
    const input = createBookingInputSchema.parse({
      ...(body as object),
      companySlug: slug,
    });

    const result = await createBooking(input);
    if (!result.ok) {
      return jsonError(result.code, result.message, result.status);
    }

    return jsonOk(
      {
        ok: true,
        reused: result.reused,
        booking: result.booking,
        emailOutbox: {
          id: result.outboxId || null,
          type: "booking.confirmed",
          status: result.outboxId ? "queued" : "skipped_idempotent_reuse",
        },
      },
      { status: result.reused ? 200 : 201 },
    );
  } catch (error) {
    if (error instanceof ZodError) return fromZodError(error);
    return jsonError("booking_create_failed", (error as Error).message, 500);
  }
}
