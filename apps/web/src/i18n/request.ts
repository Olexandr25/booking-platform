import { cookies } from "next/headers";
import { getRequestConfig } from "next-intl/server";
import {
  defaultLocale,
  getMessages,
  locales,
  type AppLocale,
} from "@booking/i18n";

export default getRequestConfig(async () => {
  const store = await cookies();
  const cookieLocale = store.get("bp_locale")?.value;
  const locale = (
    cookieLocale && locales.includes(cookieLocale as AppLocale)
      ? cookieLocale
      : defaultLocale
  ) as AppLocale;

  return {
    locale,
    messages: getMessages(locale),
  };
});
