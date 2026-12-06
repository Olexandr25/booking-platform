/**
 * Query-key stubs for a future TanStack Query layer.
 * Server data stays on RSC / Route Handlers for now; do not mirror it into Zustand.
 */
export const companyKeys = {
  all: ["company"] as const,
  bundle: () => [...companyKeys.all, "bundle"] as const,
  bookings: (date: string, scope: "own" | "all") =>
    [...companyKeys.all, "bookings", date, scope] as const,
};

export const bookingKeys = {
  all: ["booking"] as const,
  catalog: (slug: string) => [...bookingKeys.all, "catalog", slug] as const,
  slots: (slug: string, date: string) =>
    [...bookingKeys.all, "slots", slug, date] as const,
  me: (slug: string) => [...bookingKeys.all, "me", slug] as const,
};

export const platformKeys = {
  all: ["platform"] as const,
  companies: () => [...platformKeys.all, "companies"] as const,
};
