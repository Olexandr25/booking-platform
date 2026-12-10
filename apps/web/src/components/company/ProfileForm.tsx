"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { updateCompanyProfileInputSchema } from "@booking/domain";
import { localeLabels, locales } from "@booking/i18n";
import {
  Button,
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
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";
import type { CompanyRecord } from "@/lib/data/types";
import { useUpdateCompanyProfile } from "@/lib/query/company";

type ProfileValues = z.infer<typeof updateCompanyProfileInputSchema>;

export function ProfileForm({ initial }: { initial: CompanyRecord }) {
  const t = useTranslations("company.profile");
  const tCommon = useTranslations("common");
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const updateProfile = useUpdateCompanyProfile();

  const form = useForm<ProfileValues>({
    resolver: zodResolver(updateCompanyProfileInputSchema),
    defaultValues: {
      name: initial.name,
      slug: initial.slug,
      description: initial.description ?? "",
      defaultLocale: initial.defaultLocale,
    },
  });

  const slug = form.watch("slug");

  async function onSubmit(values: ProfileValues) {
    setStatus(null);
    setError(null);
    try {
      await updateProfile.mutateAsync({
        ...values,
        description: values.description?.trim() ? values.description.trim() : null,
      });
      setStatus(t("saved"));
    } catch (err) {
      setError((err as Error).message);
    }
  }

  return (
    <form
      className="grid gap-3.5"
      onSubmit={form.handleSubmit(onSubmit)}
      noValidate
    >
      <div className="grid gap-1.5">
        <Label htmlFor="company-name">{t("name")}</Label>
        <Input
          id="company-name"
          className="h-10"
          aria-invalid={!!form.formState.errors.name}
          {...form.register("name")}
        />
        {form.formState.errors.name ? (
          <p className="text-sm text-destructive" role="alert">
            {form.formState.errors.name.message}
          </p>
        ) : null}
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor="company-description">{t("description")}</Label>
        <Textarea
          id="company-description"
          rows={3}
          {...form.register("description")}
        />
        <p className="text-sm text-muted-foreground">{t("descriptionHint")}</p>
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor="company-slug">{t("slug")}</Label>
        <Input
          id="company-slug"
          className="h-10"
          aria-invalid={!!form.formState.errors.slug}
          {...form.register("slug")}
        />
        <p className="text-sm text-muted-foreground">
          {t("slugHint", { slug: slug || "…" })}
        </p>
        {form.formState.errors.slug ? (
          <p className="text-sm text-destructive" role="alert">
            {form.formState.errors.slug.message}
          </p>
        ) : null}
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor="company-locale">{t("locale")}</Label>
        <Controller
          control={form.control}
          name="defaultLocale"
          render={({ field }) => (
            <Select value={field.value} onValueChange={field.onChange}>
              <SelectTrigger id="company-locale" className="h-10">
                <SelectValue placeholder={t("locale")} />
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
        {form.formState.errors.defaultLocale ? (
          <p className="text-sm text-destructive" role="alert">
            {form.formState.errors.defaultLocale.message}
          </p>
        ) : null}
      </div>
      <div className="flex flex-wrap gap-2 pt-1">
        <Button
          type="submit"
          disabled={updateProfile.isPending}
          className="min-h-10"
        >
          {updateProfile.isPending ? tCommon("saving") : t("save")}
        </Button>
      </div>
      {status ? <p className="text-sm text-primary">{status}</p> : null}
      {error ? (
        <p className="text-sm text-destructive" role="alert">
          {error}
        </p>
      ) : null}
    </form>
  );
}
