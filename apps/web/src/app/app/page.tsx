import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { SurfaceShell } from "@booking/ui";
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
      <div className="placeholder-panel" style={{ display: "grid", gap: "1.25rem" }}>
        <div>
          <p style={{ margin: "0 0 0.35rem" }}>
            Active location:{" "}
            <strong>{bundle?.location.name ?? "—"}</strong>
            {bundle?.location.address ? ` · ${bundle.location.address}` : ""}
          </p>
          <p className="muted" style={{ margin: "0 0 0.65rem", fontSize: "0.9rem" }}>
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
      </div>
    </SurfaceShell>
  );
}
