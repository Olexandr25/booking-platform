import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { ClientShell } from "@/components/book/ClientShell";
import { MyBookings } from "@/components/book/MyBookings";
import { getSession } from "@/lib/auth/session";
import { getCompanyBundleBySlug } from "@/lib/data/company-repo";

type Props = {
  params: Promise<{ companySlug: string }>;
};

export default async function BookMyPage({ params }: Props) {
  const t = await getTranslations("book");
  const tCommon = await getTranslations("common");
  const { companySlug } = await params;
  const bundle = await getCompanyBundleBySlug(companySlug);
  const session = await getSession();

  if (!bundle) {
    return (
      <ClientShell title={t("notFoundTitle")} subtitle={t("notFoundSubtitle")}>
        <div className="placeholder-panel">
          <p>{t("notFoundHint")}</p>
        </div>
      </ClientShell>
    );
  }

  return (
    <ClientShell title={t("myBookings")} subtitle={bundle.company.name}>
      <div className="placeholder-panel">
        <p style={{ marginTop: 0 }}>
          <Link href={`/book/${bundle.company.slug}`}>{tCommon("back")}</Link>
        </p>
        <MyBookings
          companySlug={bundle.company.slug}
          companyName={bundle.company.name}
          initialEmail={session?.email ?? null}
        />
      </div>
    </ClientShell>
  );
}
