import { createBookingInputSchema } from "@booking/domain";
import { ZodError } from "zod";
import { fromZodError, jsonError, jsonOk, readJson } from "@/lib/api/http";
import { getCompanyBundleBySlug } from "@/lib/data/company-repo";
import { assertCanCreateBooking } from "@/lib/data/subscription-gate";

/**
 * Create-booking stub: validates input + subscription gate.
 * Slot locking / persistence lands in a later slice.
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

    const bundle = await getCompanyBundleBySlug(slug);
    if (!bundle) {
      return jsonError("company_not_found", "Booking link not found", 404);
    }

    const gate = assertCanCreateBooking(bundle.subscription);
    if (!gate.allowed) {
      return jsonError(gate.code, gate.message, gate.status, {
        subscriptionStatus: bundle.subscription.status,
      });
    }

    const unknownService = input.serviceIds.find(
      (id) => !bundle.services.some((s) => s.id === id && s.isActive),
    );
    if (unknownService) {
      return jsonError(
        "invalid_service",
        `Unknown or inactive service: ${unknownService}`,
        400,
      );
    }

    return jsonOk(
      {
        ok: true,
        stub: true,
        message:
          "Booking accepted by gate checks only — persistence/slots not implemented yet.",
        preview: {
          companySlug: slug,
          serviceIds: input.serviceIds,
          staffId: input.staffId,
          startsAt: input.startsAt,
          contact: input.contact,
        },
      },
      { status: 202 },
    );
  } catch (error) {
    if (error instanceof ZodError) return fromZodError(error);
    return jsonError("booking_create_failed", (error as Error).message, 500);
  }
}
