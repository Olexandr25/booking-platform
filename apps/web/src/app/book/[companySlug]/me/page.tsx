import Link from "next/link";
import { SurfaceShell } from "@booking/ui";
import { MyBookings } from "@/components/book/MyBookings";
import { getSession } from "@/lib/auth/session";
import { getCompanyBundleBySlug } from "@/lib/data/company-repo";

type Props = {
  params: Promise<{ companySlug: string }>;
};

export default async function BookMyPage({ params }: Props) {
  const { companySlug } = await params;
  const bundle = await getCompanyBundleBySlug(companySlug);
  const session = await getSession();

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

  return (
    <SurfaceShell
      variant="client"
      title="My bookings"
      subtitle={`${bundle.company.name} · upcoming & past`}
    >
      <div className="placeholder-panel">
        <p style={{ marginTop: 0 }}>
          <Link href={`/book/${bundle.company.slug}`}>← Back to booking</Link>
        </p>
        <MyBookings
          companySlug={bundle.company.slug}
          companyName={bundle.company.name}
          initialEmail={session?.email ?? null}
        />
      </div>
    </SurfaceShell>
  );
}
