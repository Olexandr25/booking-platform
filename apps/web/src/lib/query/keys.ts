/**
 * Shared TanStack Query keys (FRONTEND_RULES-inspired).
 * Server data lives in Query cache — do not mirror into Zustand.
 */

export const companyKeys = {
  all: ["company"] as const,
  bundle: () => [...companyKeys.all, "bundle"] as const,
  profile: () => [...companyKeys.all, "profile"] as const,
  locations: () => [...companyKeys.all, "locations"] as const,
  bookings: (date: string, scope: "own" | "all", staffId?: string | null) =>
    [...companyKeys.all, "bookings", date, scope, staffId ?? null] as const,
  reviews: () => [...companyKeys.all, "reviews"] as const,
};

export const bookingKeys = {
  all: ["booking"] as const,
  catalog: (slug: string) => [...bookingKeys.all, "catalog", slug] as const,
  slots: (
    slug: string,
    date: string,
    serviceIds: string[],
    staffId: string | null,
  ) =>
    [
      ...bookingKeys.all,
      "slots",
      slug,
      date,
      [...serviceIds].sort().join(","),
      staffId,
    ] as const,
  me: (slug: string, phone?: string, email?: string) =>
    [...bookingKeys.all, "me", slug, phone ?? "", email ?? ""] as const,
};

export const platformKeys = {
  all: ["platform"] as const,
  companies: () => [...platformKeys.all, "companies"] as const,
};

export const authKeys = {
  all: ["auth"] as const,
  me: () => [...authKeys.all, "me"] as const,
};
