import type { ReactNode } from "react";
import { getTranslations } from "next-intl/server";
import { SurfaceShell } from "@booking/ui";
import { LanguagePicker } from "@/components/i18n/LanguagePicker";

export async function CompanyShell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children?: ReactNode;
}) {
  const t = await getTranslations("common");
  return (
    <SurfaceShell
      variant="company"
      brand={t("appName")}
      title={title}
      subtitle={subtitle}
      headerAction={<LanguagePicker className="grid gap-1 w-[9.5rem]" />}
    >
      {children}
    </SurfaceShell>
  );
}
