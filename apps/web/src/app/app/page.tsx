import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { SurfaceShell } from "@booking/ui";

export default async function CompanyHomePage() {
  const t = await getTranslations();

  return (
    <SurfaceShell
      variant="company"
      title={t("surfaces.company.title")}
      subtitle={t("surfaces.company.subtitle")}
    >
      <div className="placeholder-panel">
        <h2>Company shell</h2>
        <p>
          One active Location in v1 UI. Schedule toggle own↔all, services, and
          staff are next — schema already models multi-location.
        </p>
        <ul>
          <li>
            <Link href="/app/sign-in">{t("auth.signIn")}</Link>
          </li>
          <li>Active location — stub</li>
          <li>Today’s bookings — stub</li>
        </ul>
      </div>
    </SurfaceShell>
  );
}
