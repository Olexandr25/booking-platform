/** Build public book deep-link paths for company / service / staff. */

export function companyBookPath(slug: string): string {
  return `/book/${slug}`;
}

export function serviceBookPath(slug: string, serviceId: string): string {
  const params = new URLSearchParams({ serviceId });
  return `/book/${slug}?${params.toString()}`;
}

export function staffBookPath(slug: string, staffId: string): string {
  const params = new URLSearchParams({ staffId });
  return `/book/${slug}?${params.toString()}`;
}

export function parseBookDeepLink(searchParams: {
  get: (key: string) => string | null;
  getAll: (key: string) => string[];
}): { serviceIds: string[]; staffId: string | null } {
  const fromMulti = searchParams.getAll("serviceId").filter(Boolean);
  const single = searchParams.get("serviceId");
  const serviceIds =
    fromMulti.length > 0
      ? fromMulti
      : single
        ? [single]
        : [];
  return {
    serviceIds,
    staffId: searchParams.get("staffId"),
  };
}
