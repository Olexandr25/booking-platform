import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { SurfaceShell } from "@booking/ui";

export default async function PlatformHomePage() {
  const t = await getTranslations();

  return (
    <SurfaceShell
      variant="platform"
      title={t("surfaces.platform.title")}
      subtitle={t("surfaces.platform.subtitle")}
    >
      <div className="placeholder-panel">
        <h2>Scaffold placeholders</h2>
        <p>
          Companies, Trial 18d, manual invoices, end date, auto-suspend, and
          access-denied reasons land in later MVP slices — not this scaffold.
        </p>
        <ul>
          <li>
            <Link href="/platform/sign-in">{t("auth.signIn")}</Link>
          </li>
          <li>Companies list — stub</li>
          <li>Subscriptions / end dates — stub</li>
        </ul>
      </div>
    </SurfaceShell>
  );
}
