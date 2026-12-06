import { getTranslations } from "next-intl/server";
import { SurfaceShell } from "@booking/ui";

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
      <form className="placeholder-panel" action="#" method="post">
        <h2>Invite / magic link</h2>
        <p style={{ marginBottom: "1rem" }}>
          Token present: {token ? "yes (stub — not redeemed)" : "no"}
        </p>
        <label style={{ display: "grid", gap: "0.35rem", marginBottom: "1rem" }}>
          <span>{t("password")}</span>
          <input
            name="password"
            type="password"
            disabled
            style={{ padding: "0.55rem" }}
          />
        </label>
        <button type="button" disabled>
          {t("setPassword")}
        </button>
      </form>
    </SurfaceShell>
  );
}
