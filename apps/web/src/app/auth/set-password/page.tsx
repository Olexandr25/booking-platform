import { getTranslations } from "next-intl/server";
import { SurfaceShell } from "@booking/ui";
import { SetPasswordForm } from "@/components/auth/AuthForms";

type Props = {
  searchParams: Promise<{ token?: string }>;
};

/**
 * Shared invite / magic-link landing: redeem token → set password → session.
 */
export default async function SetPasswordPage({ searchParams }: Props) {
  const t = await getTranslations("auth");
  const { token } = await searchParams;

  return (
    <SurfaceShell
      variant="company"
      title={t("setPassword")}
      subtitle={t("inviteHint")}
    >
      <SetPasswordForm token={token} />
    </SurfaceShell>
  );
}
