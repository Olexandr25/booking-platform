import type { ReactNode } from "react";

/** Phone/tablet-first company surface */
export default function CompanyLayout({ children }: { children: ReactNode }) {
  return <div data-surface="company">{children}</div>;
}
