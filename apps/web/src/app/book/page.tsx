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
        <h2>Client shell</h2>
        <p>
          Discovery v1 is invite/link only. Open a company by slug — guest booking
          with phone + email comes later.
        </p>
        <ul>
          <li>
            Flow: services → staff|any → slots → contacts + consent
          </li>
          <li>
            Example path:{" "}
            <Link href="/book/demo-salon">/book/demo-salon</Link>
          </li>
        </ul>
      </div>
    </SurfaceShell>
  );
}
