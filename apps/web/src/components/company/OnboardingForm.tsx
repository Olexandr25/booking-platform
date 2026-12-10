"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { onboardCompanyInputSchema } from "@booking/domain";
import { localeLabels, locales } from "@booking/i18n";
import {
  Button,
  Card,
  CardContent,
  Input,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Textarea,
} from "@booking/ui";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";
import { apiJson } from "@/lib/query/client-api";
import { slugifyCompanyName } from "@/lib/slug";

type Values = z.infer<typeof onboardCompanyInputSchema>;

export function OnboardingForm() {
  const t = useTranslations("company.onboarding");
  const tCommon = useTranslations("common");
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const form = useForm<Values>({
    resolver: zodResolver(onboardCompanyInputSchema),
    defaultValues: {
      name: "",
      slug: "",
      description: "",
      defaultLocale: "en",
    },
  });

  const name = form.watch("name");
  useEffect(() => {
    form.setValue("slug", slugifyCompanyName(name || ""), {
      shouldValidate: !!name,
    });
  }, [form, name]);

  async function onSubmit(values: Values) {
    setError(null);
    setPending(true);
    try {
      await apiJson("/api/company/onboard", {
        method: "POST",
        body: JSON.stringify({
          ...values,
          description: values.description?.trim() ? values.description.trim() : null,
        }),
      });
      router.push("/app");
      router.refresh();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setPending(false);
    }
  }

  const slug = form.watch("slug");

  return (
    <Card>
      <CardContent className="pt-6">
        <form
          className="grid gap-3.5"
          onSubmit={form.handleSubmit(onSubmit)}
          noValidate
        >
          <div className="grid gap-1.5">
            <Label htmlFor="onboard-name">{t("name")}</Label>
            <Input
              id="onboard-name"
              className="h-10"
              aria-invalid={!!form.formState.errors.name}
              {...form.register("name")}
            />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="onboard-description">{t("description")}</Label>
            <Textarea id="onboard-description" rows={3} {...form.register("description")} />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="onboard-slug">{t("slug")}</Label>
            <Input
              id="onboard-slug"
              className="h-10"
              aria-invalid={!!form.formState.errors.slug}
              {...form.register("slug")}
            />
            <p className="text-sm text-muted-foreground">
              {t("slugHint", { slug: slug || "…" })}
            </p>
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="onboard-locale">{t("locale")}</Label>
            <Controller
              control={form.control}
              name="defaultLocale"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger id="onboard-locale" className="h-10">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {locales.map((locale) => (
                      <SelectItem key={locale} value={locale}>
                        {localeLabels[locale]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          </div>
          <Button type="submit" disabled={pending} className="min-h-10">
            {pending ? t("creating") : t("submit")}
          </Button>
          {pending ? (
            <p className="text-sm text-muted-foreground">{tCommon("loading")}</p>
          ) : null}
          {error ? (
            <p className="text-sm text-destructive" role="alert">
              {error}
            </p>
          ) : null}
        </form>
      </CardContent>
    </Card>
  );
}
