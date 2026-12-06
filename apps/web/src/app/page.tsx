import Link from "next/link";
import { getTranslations } from "next-intl/server";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
  SurfaceShell,
} from "@booking/ui";

export default async function HomePage() {
  const t = await getTranslations();

  const surfaces = [
    {
      href: "/platform",
      title: t("surfaces.platform.title"),
      subtitle: t("surfaces.platform.subtitle"),
    },
    {
      href: "/app",
      title: t("surfaces.company.title"),
      subtitle: t("surfaces.company.subtitle"),
    },
    {
      href: "/book",
      title: t("surfaces.client.title"),
      subtitle: t("surfaces.client.subtitle"),
    },
  ] as const;

  return (
    <SurfaceShell
      variant="platform"
      title={t("common.appName")}
      subtitle="Free-MVP scaffold: path-based surfaces on one Next.js deploy."
    >
      <ul className="m-0 grid list-none gap-3 p-0 md:grid-cols-3">
        {surfaces.map((surface) => (
          <li key={surface.href}>
            <Link href={surface.href} className="block no-underline">
              <Card className="h-full transition-[border-color,transform] duration-150 hover:-translate-y-px hover:border-primary">
                <CardHeader>
                  <CardTitle>{surface.title}</CardTitle>
                  <CardDescription>{surface.subtitle}</CardDescription>
                </CardHeader>
              </Card>
            </Link>
          </li>
        ))}
      </ul>
    </SurfaceShell>
  );
}
