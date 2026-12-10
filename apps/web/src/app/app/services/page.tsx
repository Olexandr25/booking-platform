import { getTranslations } from "next-intl/server";
import { AppNav } from "@/components/company/AppNav";
import { CompanyShell } from "@/components/company/CompanyShell";
import { DataModeBanner } from "@/components/company/DataModeBanner";
import { ServicesManager } from "@/components/company/ServicesManager";
import { getCompanyBundle } from "@/lib/data/company-repo";

export default async function CompanyServicesPage() {
  const t = await getTranslations("company.services");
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
      <AppNav current="/app/services" />
      <div className="placeholder-panel">
        <ServicesManager
          companySlug={bundle.company.slug}
          initialCategories={bundle.categories}
          initialServices={bundle.services}
        />
      </div>
    </CompanyShell>
  );
}
