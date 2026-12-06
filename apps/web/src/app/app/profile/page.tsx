import { SurfaceShell } from "@booking/ui";
import { AppNav } from "@/components/company/AppNav";
import { DataModeBanner } from "@/components/company/DataModeBanner";
import { ProfileForm } from "@/components/company/ProfileForm";
import { getCompanyBundle } from "@/lib/data/company-repo";

export default async function CompanyProfilePage() {
  const bundle = await getCompanyBundle();
  if (!bundle) {
    return (
      <SurfaceShell variant="company" title="Profile">
        <p>Company not found.</p>
      </SurfaceShell>
    );
  }

  return (
    <SurfaceShell
      variant="company"
      title="Profile"
      subtitle="Name, slug, and default locale for the company."
    >
      <DataModeBanner />
      <AppNav current="/app/profile" />
      <div className="placeholder-panel">
        <ProfileForm initial={bundle.company} />
      </div>
    </SurfaceShell>
  );
}
