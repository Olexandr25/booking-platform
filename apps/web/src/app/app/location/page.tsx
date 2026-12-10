import { getTranslations } from "next-intl/server";
import { AppNav } from "@/components/company/AppNav";
import { CompanyShell } from "@/components/company/CompanyShell";
import { DataModeBanner } from "@/components/company/DataModeBanner";
import { LocationsManager } from "@/components/company/LocationsManager";
import { getCompanyBundle } from "@/lib/data/company-repo";

export default async function CompanyLocationPage() {
  const t = await getTranslations("company.location");
  const bundle = await getCompanyBundle();
  if (!bundle) {
    return (
      <CompanyShell title={t("title")}>
        <p>{t("notFound")}</p>
      </CompanyShell>
    );
  }

  return (
    <CompanyShell title={t("title")} subtitle={t("subtitle")}>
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
