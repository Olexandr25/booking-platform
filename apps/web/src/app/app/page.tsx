import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { SurfaceShell } from "@booking/ui";
import { AppNav } from "@/components/company/AppNav";
import { DataModeBanner } from "@/components/company/DataModeBanner";
import { getCompanyBundle } from "@/lib/data/company-repo";

export default async function CompanyHomePage() {
  const t = await getTranslations();
  const bundle = await getCompanyBundle();

  return (
    <SurfaceShell
      variant="company"
      title={bundle?.company.name ?? t("surfaces.company.title")}
      subtitle={t("surfaces.company.subtitle")}
    >
      <DataModeBanner />
      <AppNav current="/app" />
      <div className="placeholder-panel">
        <h2>Company dashboard</h2>
        <p>
          Active location:{" "}
          <strong>{bundle?.location.name ?? "—"}</strong>
          {bundle?.location.address ? ` · ${bundle.location.address}` : ""}
        </p>
        <p>
          Subscription:{" "}
          <strong>{bundle?.subscription.status ?? "unknown"}</strong>
          {bundle?.subscription.trialEndsAt
            ? ` · trial ends ${bundle.subscription.trialEndsAt.slice(0, 10)}`
            : ""}
        </p>
        <ul>
          <li>
            <Link href={`/book/${bundle?.company.slug ?? "demo-salon"}`}>
              Open public booking link
            </Link>
          </li>
          <li>
            {bundle?.services.length ?? 0} services · {bundle?.staff.length ?? 0}{" "}
            staff
          </li>
          <li>
            <Link href="/app/sign-in">{t("auth.signIn")} (stub)</Link>
          </li>
        </ul>
      </div>
    </SurfaceShell>
  );
}
