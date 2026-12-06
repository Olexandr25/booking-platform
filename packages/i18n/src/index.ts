export { locales, defaultLocale, localeLabels, type AppLocale } from "./locales";
export {
  abbreviateLabel,
  resolveLabelPair,
  truncateLabel,
  type LabelPair,
} from "./abbrev";

import en from "./messages/en.json";
import uk from "./messages/uk.json";
import de from "./messages/de.json";
import es from "./messages/es.json";
import fr from "./messages/fr.json";
import nl from "./messages/nl.json";
import type { AppLocale } from "./locales";

export type Messages = typeof en;

export const messages: Record<AppLocale, Messages> = {
  en,
  uk,
  de,
  es,
  fr,
  nl,
};

export function getMessages(locale: AppLocale): Messages {
  return messages[locale] ?? messages.en;
}
