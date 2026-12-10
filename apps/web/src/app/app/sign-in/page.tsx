import { getTranslations } from "next-intl/server";
import { AuthForms } from "@/components/auth/AuthForms";
import { CompanyShell } from "@/components/company/CompanyShell";
import { demoAuthHints } from "@/lib/data/auth-repo";
import { isMemoryMockMode } from "@/lib/data/mode";

export default async function CompanySignInPage() {
  const t = await getTranslations("auth");

  return (
    <CompanyShell title={t("signIn")} subtitle={t("inviteHint")}>
      <AuthForms
        surface="company"
        demoHints={isMemoryMockMode() ? demoAuthHints() : undefined}
      />
    </CompanyShell>
  );
}
