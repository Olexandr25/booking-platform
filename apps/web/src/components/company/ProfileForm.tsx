"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { updateCompanyProfileInputSchema } from "@booking/domain";
import {
  Button,
  Input,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@booking/ui";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";
import type { CompanyRecord } from "@/lib/data/types";
import { useUpdateCompanyProfile } from "@/lib/query/company";

const locales = ["en", "uk", "de", "es", "fr", "nl"] as const;

type ProfileValues = z.infer<typeof updateCompanyProfileInputSchema>;

export function ProfileForm({ initial }: { initial: CompanyRecord }) {
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const updateProfile = useUpdateCompanyProfile();

  const form = useForm<ProfileValues>({
    resolver: zodResolver(updateCompanyProfileInputSchema),
    defaultValues: {
      name: initial.name,
      slug: initial.slug,
      defaultLocale: initial.defaultLocale,
    },
  });

  const slug = form.watch("slug");

  async function onSubmit(values: ProfileValues) {
    setStatus(null);
    setError(null);
    try {
      await updateProfile.mutateAsync(values);
      setStatus("Profile saved.");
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
        <Label htmlFor="company-name">Company name</Label>
        <Input
          id="company-name"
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
        <Label htmlFor="company-slug">Public slug</Label>
        <Input
          id="company-slug"
          aria-invalid={!!form.formState.errors.slug}
          {...form.register("slug")}
        />
        <p className="text-sm text-muted-foreground">
          Booking link: /book/{slug || "…"}
        </p>
        {form.formState.errors.slug ? (
          <p className="text-sm text-destructive" role="alert">
            {form.formState.errors.slug.message}
          </p>
        ) : null}
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor="company-locale">Default locale</Label>
        <Controller
          control={form.control}
          name="defaultLocale"
          render={({ field }) => (
            <Select value={field.value} onValueChange={field.onChange}>
              <SelectTrigger id="company-locale">
                <SelectValue placeholder="Locale" />
              </SelectTrigger>
              <SelectContent>
                {locales.map((locale) => (
                  <SelectItem key={locale} value={locale}>
                    {locale}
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
        <Button type="submit" disabled={updateProfile.isPending}>
          {updateProfile.isPending ? "Saving…" : "Save profile"}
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
