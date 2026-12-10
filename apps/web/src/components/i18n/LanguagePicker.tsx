"use client";

import { localeLabels, locales, type AppLocale } from "@booking/i18n";
import {
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@booking/ui";
import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

export function LanguagePicker({ className }: { className?: string }) {
  const t = useTranslations("common");
  const locale = useLocale() as AppLocale;
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [value, setValue] = useState<AppLocale>(locale);

  async function onChange(next: string) {
    const nextLocale = next as AppLocale;
    if (!locales.includes(nextLocale) || nextLocale === value) return;
    setValue(nextLocale);
    await fetch("/api/locale", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ locale: nextLocale }),
    });
    startTransition(() => {
      router.refresh();
    });
  }

  return (
    <div className={className ?? "grid gap-1.5"}>
      <Label htmlFor="language-picker" className="text-xs text-muted-foreground">
        {t("language")}
      </Label>
      <Select value={value} onValueChange={(v) => void onChange(v)} disabled={pending}>
        <SelectTrigger
          id="language-picker"
          className="h-10 w-full min-w-[9.5rem] sm:w-auto"
          aria-busy={pending}
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {locales.map((code) => (
            <SelectItem key={code} value={code}>
              {localeLabels[code]}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
