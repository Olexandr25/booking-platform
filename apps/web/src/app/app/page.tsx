import Link from "next/link";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { Card, CardContent } from "@booking/ui";
import { AppNav } from "@/components/company/AppNav";
import { CompanyShell } from "@/components/company/CompanyShell";
import { DataModeBanner } from "@/components/company/DataModeBanner";
import { DayBoard } from "@/components/company/DayBoard";
import { SetupChecklist } from "@/components/company/SetupChecklist";
import { CopyLinkButton } from "@/components/share/CopyLinkButton";
import { getSession } from "@/lib/auth/session";
import { companyBookPath } from "@/lib/booking/deep-links";
import { getCompanyBundle } from "@/lib/data/company-repo";

export default async function CompanyHomePage() {
  const t = await getTranslations();
  const session = await getSession();
  if (session && !session.companyId) {
    redirect("/app/onboarding");
  }

  const bundle = await getCompanyBundle();
  const slug = bundle?.company.slug ?? "demo-salon";
  const hasDescription = Boolean(bundle?.company.description?.trim());
  const hasServices = (bundle?.services.length ?? 0) > 0;
  const hasStaff = (bundle?.staff.length ?? 0) > 0;

  return (
    <CompanyShell
      title={bundle?.company.name ?? t("surfaces.company.title")}
      subtitle={
        bundle?.company.description?.trim() || t("surfaces.company.subtitle")
      }
    >
      <DataModeBanner />
      <AppNav current="/app" />
      {!hasDescription || !hasServices || !hasStaff ? (
        <div className="mb-4">
          <SetupChecklist
            hasDescription={hasDescription}
            hasServices={hasServices}
            hasStaff={hasStaff}
          />
        </div>
      ) : null}
      <Card>
        <CardContent className="grid gap-5 pt-6">
          <div className="grid gap-2">
            <p className="m-0 break-words">
              {t("company.home.activeLocation")}:{" "}
              <strong>{bundle?.location.name ?? "—"}</strong>
              {bundle?.location.address ? ` · ${bundle.location.address}` : ""}
              {bundle && bundle.locations.length > 1 ? (
                <>
                  {" · "}
                  <Link href="/app/location">
                    {t("company.home.locationsCount", {
                      count: bundle.locations.length,
                    })}
                  </Link>
                </>
              ) : (
                <>
                  {" · "}
                  <Link href="/app/location">
                    {t("company.home.manageLocations")}
                  </Link>
                </>
              )}
            </p>
            <p className="m-0 break-words text-sm text-muted-foreground">
              {t("company.home.subscription")}:{" "}
              <strong>{bundle?.subscription.status ?? "unknown"}</strong>
              {" · "}
              <Link href={companyBookPath(slug)}>
                {t("company.home.publicBookLink")}
              </Link>
              {" · "}
              <Link href={`/book/${slug}/me`}>
                {t("company.home.clientMyBookings")}
              </Link>
              {" · "}
              <Link href="/app/reviews">{t("company.home.reviews")}</Link>
            </p>
            <CopyLinkButton
              path={companyBookPath(slug)}
              label={t("company.home.copyBookLink")}
            />
          </div>
          <DayBoard />
        </CardContent>
      </Card>
    </CompanyShell>
  );
}
