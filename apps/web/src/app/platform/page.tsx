import { getTranslations } from "next-intl/server";
import { SurfaceShell } from "@booking/ui";
import { DataModeBanner } from "@/components/company/DataModeBanner";
import { PlatformConsole } from "@/components/platform/PlatformConsole";
import { PlatformNav } from "@/components/platform/PlatformNav";
import {
  listInvitations,
  listPlatformCompanies,
  platformAccessCopy,
} from "@/lib/data/platform-repo";

export default async function PlatformHomePage() {
  const t = await getTranslations();
  const companies = await listPlatformCompanies();
  const invitations = await listInvitations();

  return (
    <SurfaceShell
      variant="platform"
      title={t("surfaces.platform.title")}
      subtitle={t("surfaces.platform.subtitle")}
    >
      <DataModeBanner />
      <PlatformNav />
      <PlatformConsole
        initialCompanies={companies.map((row) => ({
          ...row,
          copy: platformAccessCopy(row),
        }))}
        initialInvitations={invitations}
      />
    </SurfaceShell>
  );
}
