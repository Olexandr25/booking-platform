import type { ReactNode } from "react";
import { cn } from "./lib/cn";

type SurfaceVariant = "platform" | "company" | "client";

const variantClass: Record<SurfaceVariant, string> = {
  platform: "mx-auto max-w-6xl px-6 py-8",
  company: "mx-auto min-h-dvh max-w-md overflow-x-hidden px-4 py-6",
  client: "mx-auto min-h-dvh max-w-md overflow-x-hidden px-4 py-6",
};

export function SurfaceShell({
  variant,
  title,
  subtitle,
  children,
  className,
  brand,
  headerAction,
}: {
  variant: SurfaceVariant;
  title: string;
  subtitle?: string;
  children?: ReactNode;
  className?: string;
  /** Override brand line (defaults to Booking Platform). */
  brand?: string;
  /** Optional trailing control in the header (e.g. language picker). */
  headerAction?: ReactNode;
}) {
  return (
    <main className={cn(variantClass[variant], className)}>
      <div className="mb-2 flex items-start justify-between gap-3">
        <p className="m-0 min-w-0 font-sans text-[0.8125rem] uppercase tracking-[0.04em] text-muted-foreground">
          {brand ?? "Booking Platform"}
        </p>
        {headerAction ? (
          <div className="shrink-0 pt-0.5">{headerAction}</div>
        ) : null}
      </div>
      <h1
        className={cn(
          "mb-3 mt-2 break-words font-display font-medium leading-[1.15] text-foreground",
          variant === "platform" ? "text-4xl" : "text-[1.75rem] sm:text-3xl",
        )}
      >
        {title}
      </h1>
      {subtitle ? (
        <p className="mb-6 mt-0 max-w-xl break-words font-sans text-base text-muted-foreground sm:mb-8 sm:text-[1.05rem]">
          {subtitle}
        </p>
      ) : null}
      {children}
    </main>
  );
}
