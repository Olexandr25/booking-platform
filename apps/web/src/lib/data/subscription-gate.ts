import type { CompanyRecord, SubscriptionRecord } from "./types";

export type BookingGateResult =
  | { allowed: true }
  | {
      allowed: false;
      code:
        | "company_inactive"
        | "subscription_suspended"
        | "subscription_access_denied";
      message: string;
      status: number;
    };

type CompanyActiveSlice = Pick<CompanyRecord, "isActive"> | null | undefined;

/**
 * Locked rule: inactive company OR suspended / access_denied blocks ALL new
 * bookings; existing future bookings are kept (not cancelled here).
 */
export function assertCanCreateBooking(
  subscription: SubscriptionRecord | null | undefined,
  company?: CompanyActiveSlice,
): BookingGateResult {
  if (company && company.isActive === false) {
    return {
      allowed: false,
      code: "company_inactive",
      message:
        "This company is inactive. New bookings are blocked; existing appointments stay.",
      status: 403,
    };
  }

  if (!subscription) {
    return {
      allowed: false,
      code: "subscription_suspended",
      message:
        "This company cannot accept new bookings right now (subscription missing).",
      status: 403,
    };
  }

  if (subscription.status === "suspended") {
    return {
      allowed: false,
      code: "subscription_suspended",
      message:
        subscription.suspendReason?.trim() ||
        "Subscription expired or suspended. New bookings are blocked; existing appointments stay.",
      status: 403,
    };
  }

  if (subscription.status === "access_denied") {
    return {
      allowed: false,
      code: "subscription_access_denied",
      message:
        subscription.accessDeniedReason?.trim() ||
        "Access denied by the platform. New bookings are blocked.",
      status: 403,
    };
  }

  return { allowed: true };
}
