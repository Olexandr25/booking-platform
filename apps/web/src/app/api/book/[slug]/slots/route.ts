import { listSlotsQuerySchema } from "@booking/domain";
import { ZodError } from "zod";
import { fromZodError, jsonError, jsonOk } from "@/lib/api/http";
import { listSlotsForCompany } from "@/lib/data/booking-repo";

export async function GET(
  request: Request,
  context: { params: Promise<{ slug: string }> },
) {
  const { slug } = await context.params;
  const url = new URL(request.url);

  try {
    const serviceIds = url.searchParams.getAll("serviceId");
    const staffIdRaw = url.searchParams.get("staffId");
    const query = listSlotsQuerySchema.parse({
      date: url.searchParams.get("date"),
      serviceIds,
      staffId: staffIdRaw && staffIdRaw.length > 0 ? staffIdRaw : null,
    });

    const result = await listSlotsForCompany({
      slug,
      dateYmd: query.date,
      serviceIds: query.serviceIds,
      staffId: query.staffId,
    });

    if (!result.ok) {
      return jsonError(result.code, result.message, result.status);
    }

    return jsonOk({
      ok: true,
      date: query.date,
      timezone: result.timezone,
      durationMinutes: result.durationMinutes,
      slots: result.slots,
    });
  } catch (error) {
    if (error instanceof ZodError) return fromZodError(error);
    return jsonError("slots_failed", (error as Error).message, 500);
  }
}
