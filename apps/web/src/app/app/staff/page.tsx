import { getTranslations } from "next-intl/server";
import { AppNav } from "@/components/company/AppNav";
import { CompanyShell } from "@/components/company/CompanyShell";
import { DataModeBanner } from "@/components/company/DataModeBanner";
import { StaffManager } from "@/components/company/StaffManager";
import { getCompanyBundle } from "@/lib/data/company-repo";

export default async function CompanyStaffPage() {
  const t = await getTranslations("company.staff");
  const bundle = await getCompanyBundle();
  if (!bundle) {
    return (
      <CompanyShell title={t("title")}>
        <p>{t("notFound")}</p>
      </CompanyShell>
    );
  }

  return (
    <CompanyShell
      title={t("title")}
      subtitle={t("subtitle", { location: bundle.location.name })}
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
    </CompanyShell>
  );
}
