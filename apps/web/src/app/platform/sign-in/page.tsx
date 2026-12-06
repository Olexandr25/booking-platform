import { getTranslations } from "next-intl/server";
import { SurfaceShell } from "@booking/ui";
import { AuthForms } from "@/components/auth/AuthForms";
import { demoAuthHints } from "@/lib/data/auth-repo";
import { isMemoryMockMode } from "@/lib/data/mode";

export default async function PlatformSignInPage() {
  const t = await getTranslations("auth");

  return (
    <SurfaceShell variant="platform" title={t("signIn")} subtitle={t("inviteHint")}>
      <AuthForms
        surface="platform"
        demoHints={isMemoryMockMode() ? demoAuthHints() : undefined}
      />
    </SurfaceShell>
  );
}
