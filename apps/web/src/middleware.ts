import { NextRequest, NextResponse } from "next/server";
import { defaultLocale, locales, type AppLocale } from "@booking/i18n";

const COOKIE = "bp_locale";

function resolveLocale(request: NextRequest): AppLocale {
  const cookie = request.cookies.get(COOKIE)?.value;
  if (cookie && locales.includes(cookie as AppLocale)) {
    return cookie as AppLocale;
  }

  const accept = request.headers.get("accept-language") ?? "";
  const preferred = accept
    .split(",")
    .map((part) => part.trim().split(";")[0]?.toLowerCase())
    .find((tag) => tag && locales.includes(tag.slice(0, 2) as AppLocale));

  if (preferred) {
    const short = preferred.slice(0, 2) as AppLocale;
    if (locales.includes(short)) return short;
  }

  return defaultLocale;
}

export function middleware(request: NextRequest) {
  const locale = resolveLocale(request);
  const response = NextResponse.next();
  response.headers.set("x-booking-locale", locale);
  if (!request.cookies.get(COOKIE)) {
    response.cookies.set(COOKIE, locale, {
      path: "/",
      sameSite: "lax",
      maxAge: 60 * 60 * 24 * 365,
    });
  }
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
