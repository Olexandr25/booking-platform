import { SurfaceShell } from "@booking/ui";
import { AppNav } from "@/components/company/AppNav";
import { DataModeBanner } from "@/components/company/DataModeBanner";
import { ServicesManager } from "@/components/company/ServicesManager";
import { getCompanyBundle } from "@/lib/data/company-repo";

export default async function CompanyServicesPage() {
  const bundle = await getCompanyBundle();
  if (!bundle) {
    return (
      <SurfaceShell variant="company" title="Services">
        <p>Company not found.</p>
      </SurfaceShell>
    );
  }

  return (
    <SurfaceShell
      variant="company"
      title="Services"
      subtitle={`Categories and services for ${bundle.location.name} (display prices only).`}
    >
      <DataModeBanner />
      <AppNav current="/app/services" />
      <div className="placeholder-panel">
        <ServicesManager
          companySlug={bundle.company.slug}
          initialCategories={bundle.categories}
          initialServices={bundle.services}
        />
      </div>
    </SurfaceShell>
  );
}
