import { AppNav } from "@/components/company/AppNav";
import { CompanyShell } from "@/components/company/CompanyShell";
import { DataModeBanner } from "@/components/company/DataModeBanner";
import { LocationsManager } from "@/components/company/LocationsManager";
import { getCompanyBundle } from "@/lib/data/company-repo";

export default async function CompanyLocationPage() {
  const bundle = await getCompanyBundle();
  if (!bundle) {
    return (
      <CompanyShell title="Locations">
        <p>Company not found.</p>
      </CompanyShell>
    );
  }

  return (
    <CompanyShell
      title="Locations"
      subtitle="Create branches and choose which one is active."
    >
      <DataModeBanner />
      <AppNav current="/app/location" />
      <div className="placeholder-panel">
        <LocationsManager
          initialLocations={bundle.locations}
          activeLocationId={bundle.location.id}
        />
      </div>
    </CompanyShell>
  );
}
