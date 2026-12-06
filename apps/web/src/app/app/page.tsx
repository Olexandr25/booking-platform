import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { Card, CardContent, SurfaceShell } from "@booking/ui";
import { AppNav } from "@/components/company/AppNav";
import { DataModeBanner } from "@/components/company/DataModeBanner";
import { DayBoard } from "@/components/company/DayBoard";
import { CopyLinkButton } from "@/components/share/CopyLinkButton";
import { companyBookPath } from "@/lib/booking/deep-links";
import { getCompanyBundle } from "@/lib/data/company-repo";

export default async function CompanyHomePage() {
  const t = await getTranslations();
  const bundle = await getCompanyBundle();
  const slug = bundle?.company.slug ?? "demo-salon";

  return (
    <SurfaceShell
      variant="company"
      title={bundle?.company.name ?? t("surfaces.company.title")}
      subtitle={t("surfaces.company.subtitle")}
    >
      <DataModeBanner />
      <AppNav current="/app" />
      <Card>
        <CardContent className="grid gap-5 pt-6">
          <div className="grid gap-2">
            <p className="m-0">
              Active location:{" "}
              <strong>{bundle?.location.name ?? "—"}</strong>
              {bundle?.location.address ? ` · ${bundle.location.address}` : ""}
              {bundle && bundle.locations.length > 1 ? (
                <>
                  {" · "}
                  <Link href="/app/location">
                    {bundle.locations.length} locations
                  </Link>
                </>
              ) : (
                <>
                  {" · "}
                  <Link href="/app/location">Manage locations</Link>
                </>
              )}
            </p>
            <p className="m-0 text-sm text-muted-foreground">
              Subscription:{" "}
              <strong>{bundle?.subscription.status ?? "unknown"}</strong>
              {" · "}
              <Link href={companyBookPath(slug)}>Public book link</Link>
              {" · "}
              <Link href={`/book/${slug}/me`}>Client my bookings</Link>
              {" · "}
              <Link href="/app/reviews">Reviews</Link>
            </p>
            <CopyLinkButton
              path={companyBookPath(slug)}
              label="Copy company book link"
            />
          </div>
          <DayBoard />
        </CardContent>
      </Card>
    </SurfaceShell>
  );
}
