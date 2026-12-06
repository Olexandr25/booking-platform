import type { ReactNode } from "react";
import { cn } from "./lib/cn";

type SurfaceVariant = "platform" | "company" | "client";

const variantClass: Record<SurfaceVariant, string> = {
  platform: "mx-auto max-w-6xl px-6 py-8",
  company: "mx-auto min-h-dvh max-w-md px-4 py-6",
  client: "mx-auto min-h-dvh max-w-md px-4 py-6",
};

export function SurfaceShell({
  variant,
  title,
  subtitle,
  children,
  className,
}: {
  variant: SurfaceVariant;
  title: string;
  subtitle?: string;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <main className={cn(variantClass[variant], className)}>
      <p className="m-0 font-sans text-[0.8125rem] uppercase tracking-[0.04em] text-muted-foreground">
        Booking Platform
      </p>
      <h1
        className={cn(
          "mb-3 mt-2 font-display font-medium leading-[1.15] text-foreground",
          variant === "platform" ? "text-4xl" : "text-3xl",
        )}
      >
        {title}
      </h1>
      {subtitle ? (
        <p className="mb-8 mt-0 max-w-xl font-sans text-[1.05rem] text-muted-foreground">
          {subtitle}
        </p>
      ) : null}
      {children}
    </main>
  );
}
