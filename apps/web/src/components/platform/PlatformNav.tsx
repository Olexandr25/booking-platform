import Link from "next/link";

export function PlatformNav() {
  return (
    <nav
      aria-label="Platform"
      style={{
        display: "flex",
        gap: "0.75rem",
        marginBottom: "1.25rem",
        paddingBottom: "0.75rem",
        borderBottom: "1px solid var(--bp-color-line)",
      }}
    >
      <Link href="/platform">Companies</Link>
      <Link href="/platform/sign-in">Sign in (stub)</Link>
      <Link href="/app">Company app</Link>
      <Link href="/book/demo-salon">Demo book</Link>
    </nav>
  );
}
