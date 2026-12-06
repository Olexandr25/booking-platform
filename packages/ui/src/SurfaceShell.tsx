import type { CSSProperties, ReactNode } from "react";

type SurfaceVariant = "platform" | "company" | "client";

const variantStyles: Record<SurfaceVariant, CSSProperties> = {
  platform: {
    maxWidth: "72rem",
    margin: "0 auto",
    padding: "var(--bp-space-8) var(--bp-space-6)",
  },
  company: {
    maxWidth: "28rem",
    margin: "0 auto",
    padding: "var(--bp-space-6) var(--bp-space-4)",
    minHeight: "100dvh",
  },
  client: {
    maxWidth: "28rem",
    margin: "0 auto",
    padding: "var(--bp-space-6) var(--bp-space-4)",
    minHeight: "100dvh",
  },
};

export function SurfaceShell({
  variant,
  title,
  subtitle,
  children,
}: {
  variant: SurfaceVariant;
  title: string;
  subtitle?: string;
  children?: ReactNode;
}) {
  return (
    <main style={variantStyles[variant]}>
      <p
        style={{
          margin: 0,
          fontFamily: "var(--bp-font-sans)",
          fontSize: "0.8125rem",
          letterSpacing: "0.04em",
          textTransform: "uppercase",
          color: "var(--bp-color-ink-muted)",
        }}
      >
        Booking Platform
      </p>
      <h1
        style={{
          margin: "var(--bp-space-2) 0 var(--bp-space-3)",
          fontFamily: "var(--bp-font-display)",
          fontWeight: 560,
          fontSize: variant === "platform" ? "2.5rem" : "2rem",
          lineHeight: 1.15,
          color: "var(--bp-color-ink)",
        }}
      >
        {title}
      </h1>
      {subtitle ? (
        <p
          style={{
            margin: "0 0 var(--bp-space-8)",
            fontFamily: "var(--bp-font-sans)",
            fontSize: "1.05rem",
            color: "var(--bp-color-ink-muted)",
            maxWidth: "36rem",
          }}
        >
          {subtitle}
        </p>
      ) : null}
      {children}
    </main>
  );
}
