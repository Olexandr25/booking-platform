import Link from "next/link";

const links = [
  { href: "/app", label: "Home" },
  { href: "/app/profile", label: "Profile" },
  { href: "/app/location", label: "Location" },
  { href: "/app/services", label: "Services" },
  { href: "/app/staff", label: "Staff" },
  { href: "/app/availability", label: "Hours" },
  { href: "/app/reviews", label: "Reviews" },
] as const;

export function AppNav({ current }: { current?: string }) {
  return (
    <nav
      aria-label="Company"
      style={{
        display: "flex",
        gap: "0.35rem",
        overflowX: "auto",
        paddingBottom: "0.75rem",
        marginBottom: "1rem",
        borderBottom: "1px solid var(--bp-color-line)",
        WebkitOverflowScrolling: "touch",
      }}
    >
      {links.map((link) => {
        const active = current === link.href;
        return (
          <Link
            key={link.href}
            href={link.href}
            style={{
              flex: "0 0 auto",
              padding: "0.45rem 0.7rem",
              borderRadius: "var(--bp-radius-sm)",
              border: `1px solid ${active ? "var(--bp-color-accent)" : "var(--bp-color-line)"}`,
              background: active
                ? "var(--bp-color-accent-soft)"
                : "var(--bp-color-paper-elevated)",
              color: "var(--bp-color-ink)",
              textDecoration: "none",
              fontSize: "0.9rem",
              whiteSpace: "nowrap",
            }}
          >
            {link.label}
          </Link>
        );
      })}
    </nav>
  );
}
