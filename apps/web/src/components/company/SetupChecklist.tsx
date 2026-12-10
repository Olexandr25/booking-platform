import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { Button, Card, CardContent } from "@booking/ui";

export async function SetupChecklist({
  hasDescription,
  hasServices,
  hasStaff,
}: {
  hasDescription: boolean;
  hasServices: boolean;
  hasStaff: boolean;
}) {
  const t = await getTranslations("company.home");
  const complete = hasDescription && hasServices && hasStaff;

  return (
    <Card>
      <CardContent className="grid gap-3 pt-6">
        <div className="grid gap-1">
          <h2 className="m-0 font-display text-xl font-medium">
            {t("setupTitle")}
          </h2>
          <p className="m-0 text-sm text-muted-foreground">
            {complete ? t("setupDone") : t("setupSubtitle")}
          </p>
        </div>
        <ul className="m-0 grid list-none gap-2 p-0">
          <li className="flex items-center justify-between gap-3 rounded-md border border-border px-3 py-2 text-sm">
            <span className={hasDescription ? "text-muted-foreground line-through" : ""}>
              {t("setupProfile")}
            </span>
            {!hasDescription ? (
              <Button asChild size="sm" variant="secondary">
                <Link href="/app/profile">{t("goProfile")}</Link>
              </Button>
            ) : null}
          </li>
          <li className="flex items-center justify-between gap-3 rounded-md border border-border px-3 py-2 text-sm">
            <span className={hasServices ? "text-muted-foreground line-through" : ""}>
              {t("setupServices")}
            </span>
            {!hasServices ? (
              <Button asChild size="sm" variant="secondary">
                <Link href="/app/services">{t("goServices")}</Link>
              </Button>
            ) : null}
          </li>
          <li className="flex items-center justify-between gap-3 rounded-md border border-border px-3 py-2 text-sm">
            <span className={hasStaff ? "text-muted-foreground line-through" : ""}>
              {t("setupStaff")}
            </span>
            {!hasStaff ? (
              <Button asChild size="sm" variant="secondary">
                <Link href="/app/staff">{t("goStaff")}</Link>
              </Button>
            ) : null}
          </li>
        </ul>
      </CardContent>
    </Card>
  );
}
