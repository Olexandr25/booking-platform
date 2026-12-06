import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { SurfaceShell } from "@booking/ui";

export default async function HomePage() {
  const t = await getTranslations();

  return (
    <SurfaceShell
      variant="platform"
      title={t("common.appName")}
      subtitle="Free-MVP scaffold: path-based surfaces on one Next.js deploy."
    >
      <ul className="home-links">
        <li>
          <Link href="/platform">
            <strong>{t("surfaces.platform.title")}</strong>
            <span>{t("surfaces.platform.subtitle")}</span>
          </Link>
        </li>
        <li>
          <Link href="/app">
            <strong>{t("surfaces.company.title")}</strong>
            <span>{t("surfaces.company.subtitle")}</span>
          </Link>
        </li>
        <li>
          <Link href="/book">
            <strong>{t("surfaces.client.title")}</strong>
            <span>{t("surfaces.client.subtitle")}</span>
          </Link>
        </li>
      </ul>
    </SurfaceShell>
  );
}
