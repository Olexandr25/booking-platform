import { describeDataMode } from "@/lib/data/company-repo";

export function DataModeBanner() {
  const mode = describeDataMode();
  if (mode.mode === "postgres") return null;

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
      <strong>memory-mock</strong> — {mode.note}
    </p>
  );
}
