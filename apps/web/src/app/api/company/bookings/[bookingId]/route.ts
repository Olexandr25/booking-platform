import { updateBookingStatusInputSchema } from "@booking/domain";
import { ZodError } from "zod";
import { fromZodError, jsonError, jsonOk, readJson } from "@/lib/api/http";
import { updateBookingStatus } from "@/lib/data/booking-repo";

/** Confirm / complete / cancel / no-show a company booking. */
export async function PATCH(
  request: Request,
  context: { params: Promise<{ bookingId: string }> },
) {
  const { bookingId } = await context.params;

  try {
    const body = await readJson<unknown>(request);
    const input = updateBookingStatusInputSchema.parse(body);
    const result = await updateBookingStatus({
      bookingId,
      status: input.status,
    });
    if (!result.ok) {
      return jsonError(result.code, result.message, result.status);
    }
    return jsonOk({ ok: true, booking: result.booking });
  } catch (error) {
    if (error instanceof ZodError) return fromZodError(error);
    return jsonError("booking_status_failed", (error as Error).message, 500);
  }
}
