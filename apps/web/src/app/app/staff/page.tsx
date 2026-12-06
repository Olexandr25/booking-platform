import { SurfaceShell } from "@booking/ui";
import { AppNav } from "@/components/company/AppNav";
import { DataModeBanner } from "@/components/company/DataModeBanner";
import { StaffManager } from "@/components/company/StaffManager";
import { getCompanyBundle } from "@/lib/data/company-repo";

export default async function CompanyStaffPage() {
  const bundle = await getCompanyBundle();
  if (!bundle) {
    return (
      <SurfaceShell variant="company" title="Staff">
        <p>Company not found.</p>
      </SurfaceShell>
    );
  }

  return (
    <SurfaceShell
      variant="company"
      title="Staff"
      subtitle={`People who deliver services at ${bundle.location.name}.`}
    >
      <DataModeBanner />
      <AppNav current="/app/staff" />
      <div className="placeholder-panel">
        <StaffManager
          companySlug={bundle.company.slug}
          initialStaff={bundle.staff}
          services={bundle.services}
        />
      </div>
    </SurfaceShell>
  );
}
