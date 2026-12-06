import { getTranslations } from "next-intl/server";
import { SurfaceShell } from "@booking/ui";
import { AuthForms } from "@/components/auth/AuthForms";
import { demoAuthHints } from "@/lib/data/auth-repo";
import { isMemoryMockMode } from "@/lib/data/mode";

export default async function CompanySignInPage() {
  const t = await getTranslations("auth");

  return (
    <SurfaceShell variant="company" title={t("signIn")} subtitle={t("inviteHint")}>
      <AuthForms
        surface="company"
        demoHints={isMemoryMockMode() ? demoAuthHints() : undefined}
      />
    </SurfaceShell>
  );
}
