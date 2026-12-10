import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { Button } from "@booking/ui";
import { CompanyShell } from "@/components/company/CompanyShell";
import { OnboardingForm } from "@/components/company/OnboardingForm";
import { getSession } from "@/lib/auth/session";

export default async function CompanyOnboardingPage() {
  const t = await getTranslations("company.onboarding");
  const session = await getSession();

  if (!session) {
    return (
      <CompanyShell title={t("title")} subtitle={t("signedOut")}>
        <Button asChild className="min-h-10">
          <Link href="/app/sign-in">{t("goSignIn")}</Link>
        </Button>
      </CompanyShell>
    );
  }

  if (session.companyId) {
    const { redirect } = await import("next/navigation");
    redirect("/app");
  }

  return (
    <CompanyShell title={t("title")} subtitle={t("subtitle")}>
      <OnboardingForm />
    </CompanyShell>
  );
}
