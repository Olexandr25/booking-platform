import { listDayBookingsQuerySchema } from "@booking/domain";
import { ZodError } from "zod";
import { fromZodError, jsonError, jsonOk } from "@/lib/api/http";
import { getSession } from "@/lib/auth/session";
import { listDayBookings } from "@/lib/data/booking-repo";
import { getCompanyBundle } from "@/lib/data/company-repo";

/** Day board: bookings for a local date, own or all staff. */
export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const query = listDayBookingsQuerySchema.parse({
      date: url.searchParams.get("date") ?? undefined,
      scope: url.searchParams.get("scope") ?? "all",
      staffId: url.searchParams.get("staffId") ?? undefined,
    });

    const session = await getSession();
    const result = await listDayBookings({
      query,
      viewerUserId: session?.userId ?? null,
    });
    if (!result.ok) {
      return jsonError(result.code, result.message, result.status);
    }

    const bundle = await getCompanyBundle();
    const { ok: _ok, ...day } = result;
    return jsonOk({
      ok: true,
      ...day,
      staff: bundle?.staff ?? [],
      services: bundle?.services ?? [],
    });
  } catch (error) {
    if (error instanceof ZodError) return fromZodError(error);
    return jsonError("bookings_list_failed", (error as Error).message, 500);
  }
}
