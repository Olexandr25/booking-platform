import { SurfaceShell } from "@booking/ui";
import { AppNav } from "@/components/company/AppNav";
import { DataModeBanner } from "@/components/company/DataModeBanner";
import { LocationForm } from "@/components/company/LocationForm";
import { getCompanyBundle } from "@/lib/data/company-repo";

export default async function CompanyLocationPage() {
  const bundle = await getCompanyBundle();
  if (!bundle) {
    return (
      <SurfaceShell variant="company" title="Location">
        <p>Company not found.</p>
      </SurfaceShell>
    );
  }

  return (
    <SurfaceShell
      variant="company"
      title="Active location"
      subtitle="One active location in v1 UI."
    >
      <DataModeBanner />
      <AppNav current="/app/location" />
      <div className="placeholder-panel">
        <LocationForm initial={bundle.location} />
      </div>
    </SurfaceShell>
  );
}
