import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { ClientShell } from "@/components/book/ClientShell";
import { BookingFlow } from "@/components/book/BookingFlow";
import { parseBookDeepLink } from "@/lib/booking/deep-links";
import { getCompanyBundleBySlug } from "@/lib/data/company-repo";
import { assertCanCreateBooking } from "@/lib/data/subscription-gate";

type Props = {
  params: Promise<{ companySlug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function toURLSearchParams(
  raw: Record<string, string | string[] | undefined>,
): URLSearchParams {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(raw)) {
    if (Array.isArray(value)) {
      for (const item of value) params.append(key, item);
    } else if (typeof value === "string") {
      params.set(key, value);
    }
  }
  return params;
}

export default async function BookCompanyPage({ params, searchParams }: Props) {
  const t = await getTranslations("book");
  const { companySlug } = await params;
  const query = parseBookDeepLink(toURLSearchParams(await searchParams));
  const bundle = await getCompanyBundleBySlug(companySlug);

  if (!bundle) {
    return (
      <ClientShell title={t("notFoundTitle")} subtitle={t("notFoundSubtitle")}>
        <div className="placeholder-panel">
          <p>{t("notFoundHint")}</p>
        </div>
      </ClientShell>
    );
  }

  const gate = assertCanCreateBooking(bundle.subscription, bundle.company);
  const consent =
    [...bundle.consentTexts].sort((a, b) =>
      b.publishedAt.localeCompare(a.publishedAt),
    )[0] ?? null;

  const subtitleParts = [
    bundle.location.name,
    bundle.location.address,
    bundle.company.description?.trim() || null,
  ].filter(Boolean);

  return (
    <ClientShell
      title={bundle.company.name}
      subtitle={subtitleParts.join(" · ")}
    >
      <div className="placeholder-panel">
        <p style={{ marginTop: 0 }}>
          <Link href={`/book/${bundle.company.slug}/me`}>{t("myBookings")}</Link>
        </p>
        <BookingFlow
          companySlug={bundle.company.slug}
          companyName={bundle.company.name}
          timezone={bundle.location.timezone}
          categories={bundle.categories.filter(
            (c) => c.locationId === bundle.location.id,
          )}
          services={bundle.services.filter(
            (s) => s.isActive && s.locationId === bundle.location.id,
          )}
          staff={bundle.staff.filter(
            (s) => s.isActive && s.locationId === bundle.location.id,
          )}
          consent={consent}
          acceptsNewBookings={gate.allowed}
          bookingBlockedMessage={gate.allowed ? null : gate.message}
          initialServiceIds={query.serviceIds}
          initialStaffId={query.staffId}
        />
      </div>
    </ClientShell>
  );
}
