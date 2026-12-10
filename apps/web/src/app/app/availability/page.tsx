import { AppNav } from "@/components/company/AppNav";
import { AvailabilityEditor } from "@/components/company/AvailabilityEditor";
import { CompanyShell } from "@/components/company/CompanyShell";
import { DataModeBanner } from "@/components/company/DataModeBanner";
import { getCompanyBundle } from "@/lib/data/company-repo";

export default async function CompanyAvailabilityPage() {
  const bundle = await getCompanyBundle();
  if (!bundle) {
    return (
      <CompanyShell title="Hours">
        <p>Company not found.</p>
      </CompanyShell>
    );
  }

  return (
    <CompanyShell
      title="Availability"
      subtitle={`Weekly hours and blockouts for ${bundle.location.name}.`}
    >
      <DataModeBanner />
      <AppNav current="/app/availability" />
      <div className="placeholder-panel">
        <AvailabilityEditor
          initialRules={bundle.rules}
          initialBlockouts={bundle.blockouts}
          staff={bundle.staff}
        />
      </div>
    </CompanyShell>
  );
}
