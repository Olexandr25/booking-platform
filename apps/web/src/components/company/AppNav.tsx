"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { abbreviateLabel } from "@booking/i18n";
import { cn } from "@booking/ui";

const links = [
  { href: "/app", key: "home" },
  { href: "/app/profile", key: "profile" },
  { href: "/app/location", key: "location" },
  { href: "/app/services", key: "services" },
  { href: "/app/staff", key: "staff" },
  { href: "/app/availability", key: "availability" },
  { href: "/app/reviews", key: "reviews" },
] as const;

export function AppNav({ current }: { current?: string }) {
  const t = useTranslations("nav");

  return (
    <nav
      aria-label={t("ariaCompany")}
      className="mb-4 flex gap-1.5 overflow-x-auto border-b border-border pb-3 [-webkit-overflow-scrolling:touch]"
    >
      {links.map((link) => {
        const active = current === link.href;
        const full = t(`${link.key}.full`);
        const short = t(`${link.key}.short`);
        const label = abbreviateLabel(full, short, 12);
        return (
          <Link
            key={link.href}
            href={link.href}
            title={full}
            className={cn(
              "shrink-0 whitespace-nowrap rounded-md border px-2.5 py-1.5 text-sm no-underline transition-colors",
              active
                ? "border-primary bg-accent text-accent-foreground"
                : "border-border bg-card text-foreground hover:border-primary/50",
            )}
          >
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
