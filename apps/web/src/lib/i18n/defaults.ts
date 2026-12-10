import type { AppLocale } from "@booking/i18n";
import { getMessages } from "@booking/i18n";

/** Localized default location name used when provisioning a company. */
export function mainLocationName(locale: AppLocale | string): string {
  const messages = getMessages(
    (["en", "uk", "de", "es", "fr", "nl"].includes(locale)
      ? locale
      : "en") as AppLocale,
  );
  return messages.defaults.mainLocation;
}

/** Canonical English GDPR consent body stored in seed / provision. */
export const DEFAULT_CONSENT_BODY_EN =
  "I agree to the processing of my contact details for this booking and related reminders (GDPR).";

export function isDefaultConsentBody(body: string | null | undefined): boolean {
  if (!body) return true;
  const normalized = body.trim();
  if (normalized === DEFAULT_CONSENT_BODY_EN) return true;
  // Also treat known localized seed variants as the default template.
  for (const locale of ["en", "uk", "de", "es", "fr", "nl"] as const) {
    if (normalized === getMessages(locale).consent.defaultBody) return true;
  }
  return false;
}
