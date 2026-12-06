import type { ReactNode } from "react";

/** Phone/tablet-first client booking surface */
export default function BookLayout({ children }: { children: ReactNode }) {
  return <div data-surface="client">{children}</div>;
}
