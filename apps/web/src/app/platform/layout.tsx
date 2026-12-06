import type { ReactNode } from "react";

/** Desktop-first ops surface */
export default function PlatformLayout({ children }: { children: ReactNode }) {
  return <div data-surface="platform">{children}</div>;
}
