import { getTranslations } from "next-intl/server";
import { SurfaceShell } from "@booking/ui";

export default async function PlatformSignInPage() {
  const t = await getTranslations("auth");

  return (
    <SurfaceShell variant="platform" title={t("signIn")} subtitle={t("inviteHint")}>
      <form className="placeholder-panel" action="#" method="post">
        <h2>Email + password</h2>
        <p style={{ marginBottom: "1rem" }}>
          Auth is stubbed. Wire session cookies before enabling submits.
        </p>
        <label style={{ display: "grid", gap: "0.35rem", marginBottom: "0.75rem" }}>
          <span>{t("email")}</span>
          <input
            name="email"
            type="email"
            disabled
            placeholder="ops@example.com"
            style={{ padding: "0.55rem 0.65rem" }}
          />
        </label>
        <label style={{ display: "grid", gap: "0.35rem", marginBottom: "1rem" }}>
          <span>{t("password")}</span>
          <input
            name="password"
            type="password"
            disabled
            placeholder="••••••••"
            style={{ padding: "0.55rem 0.65rem" }}
          />
        </label>
        <button type="button" disabled>
          {t("signIn")}
        </button>
        <p style={{ marginTop: "1rem" }}>{t("magicLink")} (stub)</p>
      </form>
    </SurfaceShell>
  );
}
