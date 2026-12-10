import { getTranslations } from "next-intl/server";
import { AppNav } from "@/components/company/AppNav";
import { CompanyShell } from "@/components/company/CompanyShell";
import { DataModeBanner } from "@/components/company/DataModeBanner";
import { ProfileForm } from "@/components/company/ProfileForm";
import { getCompanyBundle } from "@/lib/data/company-repo";

export default async function CompanyProfilePage() {
  const t = await getTranslations("company.profile");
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
      <AppNav current="/app/profile" />
      <div className="placeholder-panel">
        <ProfileForm initial={bundle.company} />
      </div>
    </CompanyShell>
  );
}
