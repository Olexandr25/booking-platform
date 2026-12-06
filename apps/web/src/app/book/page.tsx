import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { SurfaceShell } from "@booking/ui";

export default async function BookHomePage() {
  const t = await getTranslations();

  return (
    <SurfaceShell
      variant="client"
      title={t("surfaces.client.title")}
      subtitle={t("surfaces.client.subtitle")}
    >
      <div className="placeholder-panel">
        <h2>Client booking</h2>
        <p>
          Discovery v1 is invite/link only. Guest booking needs name, phone,
          email, and consent.
        </p>
        <ul>
          <li>Flow: services → staff|any → slots → contacts + consent → confirm</li>
          <li>
            Try{" "}
            <Link href="/book/demo-salon">/book/demo-salon</Link>
          </li>
          <li>
            Upcoming / past:{" "}
            <Link href="/book/demo-salon/me">/book/demo-salon/me</Link>
          </li>
        </ul>
      </div>
    </SurfaceShell>
  );
}
