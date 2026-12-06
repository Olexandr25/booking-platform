import { SurfaceShell } from "@booking/ui";
import { BookingFlow } from "@/components/book/BookingFlow";
import { getCompanyBundleBySlug } from "@/lib/data/company-repo";
import { assertCanCreateBooking } from "@/lib/data/subscription-gate";

type Props = {
  params: Promise<{ companySlug: string }>;
};

export default async function BookCompanyPage({ params }: Props) {
  const { companySlug } = await params;
  const bundle = await getCompanyBundleBySlug(companySlug);

  if (!bundle) {
    return (
      <SurfaceShell
        variant="client"
        title="Not found"
        subtitle="This booking link is unknown or inactive."
      >
        <div className="placeholder-panel">
          <p>Ask the business for a fresh invite link.</p>
        </div>
      </SurfaceShell>
    );
  }

  const gate = assertCanCreateBooking(bundle.subscription);

  return (
    <SurfaceShell
      variant="client"
      title={bundle.company.name}
      subtitle={`${bundle.location.name}${bundle.location.address ? ` · ${bundle.location.address}` : ""}`}
    >
      <div className="placeholder-panel">
        <BookingFlow
          companySlug={bundle.company.slug}
          companyName={bundle.company.name}
          categories={bundle.categories}
          services={bundle.services.filter((s) => s.isActive)}
          staff={bundle.staff.filter((s) => s.isActive)}
          acceptsNewBookings={gate.allowed}
          bookingBlockedMessage={gate.allowed ? null : gate.message}
        />
      </div>
    </SurfaceShell>
  );
}
