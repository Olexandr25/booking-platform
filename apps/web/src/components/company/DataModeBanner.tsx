import { getTranslations } from "next-intl/server";
import { describeDataMode } from "@/lib/data/company-repo";

export async function DataModeBanner() {
  const mode = describeDataMode();
  if (mode.mode === "postgres") return null;
  const t = await getTranslations("dataMode");

  return (
    <p
      role="status"
      style={{
        margin: "0 0 1rem",
        padding: "0.65rem 0.75rem",
        borderRadius: "var(--bp-radius-sm)",
        background: "#fff4e5",
        border: "1px solid #f0d7a8",
        color: "var(--bp-color-warn)",
        fontSize: "0.875rem",
        lineHeight: 1.4,
      }}
    >
      <strong>memory-mock</strong> — {t("note")}
    </p>
  );
}
