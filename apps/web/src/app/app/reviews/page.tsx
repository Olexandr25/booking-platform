import { getTranslations } from "next-intl/server";
import { AppNav } from "@/components/company/AppNav";
import { CompanyShell } from "@/components/company/CompanyShell";
import { DataModeBanner } from "@/components/company/DataModeBanner";
import { ReviewsManager } from "@/components/company/ReviewsManager";
import { getCompanyBundle } from "@/lib/data/company-repo";

export default async function CompanyReviewsPage() {
  const t = await getTranslations("company.reviews");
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
      <AppNav current="/app/reviews" />
      <div className="placeholder-panel">
        <ReviewsManager />
      </div>
    </CompanyShell>
  );
}
