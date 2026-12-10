import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { ClientShell } from "@/components/book/ClientShell";

export default async function BookHomePage() {
  const t = await getTranslations();

  return (
    <ClientShell
      title={t("surfaces.client.title")}
      subtitle={t("surfaces.client.subtitle")}
    >
      <div className="placeholder-panel">
        <p className="m-0 text-sm text-muted-foreground">
          <Link href="/book/demo-salon">/book/demo-salon</Link>
        </p>
      </div>
    </ClientShell>
  );
}
