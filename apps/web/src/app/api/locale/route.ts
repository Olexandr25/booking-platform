import { locales, type AppLocale } from "@booking/i18n";
import { cookies } from "next/headers";
import { ZodError, z } from "zod";
import { fromZodError, jsonError, jsonOk, readJson } from "@/lib/api/http";

const bodySchema = z.object({
  locale: z.custom<AppLocale>(
    (value): value is AppLocale =>
      typeof value === "string" && locales.includes(value as AppLocale),
  ),
});

export async function POST(request: Request) {
  try {
    const body = await readJson<unknown>(request);
    const { locale } = bodySchema.parse(body);
    const jar = await cookies();
    jar.set("bp_locale", locale, {
      path: "/",
      sameSite: "lax",
      maxAge: 60 * 60 * 24 * 365,
    });
    return jsonOk({ ok: true, locale });
  } catch (error) {
    if (error instanceof ZodError) return fromZodError(error);
    return jsonError("locale_update_failed", (error as Error).message, 400);
  }
}
