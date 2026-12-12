import { jsonError, jsonOk } from "@/lib/api/http";
import { getCompanyBundleBySlug } from "@/lib/data/company-repo";
import { assertCanCreateBooking } from "@/lib/data/subscription-gate";

/** Public catalog shell for invite/link discovery. */
export async function GET(
  _request: Request,
  context: { params: Promise<{ slug: string }> },
) {
  const { slug } = await context.params;
  const bundle = await getCompanyBundleBySlug(slug);
  if (!bundle) {
    return jsonError("company_not_found", "Booking link not found", 404);
  }

  const gate = assertCanCreateBooking(bundle.subscription, bundle.company);

  const consent =
    [...bundle.consentTexts].sort((a, b) =>
      b.publishedAt.localeCompare(a.publishedAt),
    )[0] ?? null;

  return jsonOk({
    ok: true,
    company: {
      name: bundle.company.name,
      slug: bundle.company.slug,
      defaultLocale: bundle.company.defaultLocale,
      isActive: bundle.company.isActive,
    },
    location: {
      id: bundle.location.id,
      name: bundle.location.name,
      timezone: bundle.location.timezone,
      address: bundle.location.address,
    },
    categories: bundle.categories,
    services: bundle.services.filter(
      (s) => s.isActive && s.locationId === bundle.location.id,
    ),
    staff: bundle.staff.filter(
      (s) => s.isActive && s.locationId === bundle.location.id,
    ),
    consent,
    acceptsNewBookings: gate.allowed,
    bookingBlocked: gate.allowed
      ? null
      : { code: gate.code, message: gate.message },
  });
}
