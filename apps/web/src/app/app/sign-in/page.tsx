import { getTranslations } from "next-intl/server";
import { SurfaceShell } from "@booking/ui";

export default async function CompanySignInPage() {
  const t = await getTranslations("auth");

  return (
    <SurfaceShell variant="company" title={t("signIn")} subtitle={t("inviteHint")}>
      <form className="placeholder-panel" action="#" method="post">
        <h2>Email + password</h2>
        <p style={{ marginBottom: "1rem" }}>
          Invite/magic link → {t("setPassword")} is stubbed in{" "}
          <code>src/lib/auth</code>.
        </p>
        <label style={{ display: "grid", gap: "0.35rem", marginBottom: "0.75rem" }}>
          <span>{t("email")}</span>
          <input name="email" type="email" disabled style={{ padding: "0.55rem" }} />
        </label>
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
          {t("signIn")}
        </button>
      </form>
    </SurfaceShell>
  );
}
