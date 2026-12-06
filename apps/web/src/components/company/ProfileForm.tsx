"use client";

import { useState } from "react";
import type { CompanyRecord } from "@/lib/data/types";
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

const locales = ["en", "uk", "de", "es", "fr", "nl"] as const;

export function ProfileForm({ initial }: { initial: CompanyRecord }) {
  const [name, setName] = useState(initial.name);
  const [slug, setSlug] = useState(initial.slug);
  const [defaultLocale, setDefaultLocale] = useState(initial.defaultLocale);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    setStatus(null);
    setError(null);
    try {
      const res = await fetch("/api/company/profile", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name, slug, defaultLocale }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message ?? "Save failed");
      setStatus("Profile saved.");
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="grid gap-3.5" onSubmit={onSubmit}>
      <div className="grid gap-1.5">
        <Label htmlFor="company-name">Company name</Label>
        <Input
          id="company-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
        />
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor="company-slug">Public slug</Label>
        <Input
          id="company-slug"
          value={slug}
          onChange={(e) => setSlug(e.target.value)}
          pattern="[a-z0-9]+(?:-[a-z0-9]+)*"
          required
        />
        <p className="text-sm text-muted-foreground">
          Booking link: /book/{slug || "…"}
        </p>
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor="company-locale">Default locale</Label>
        <Select
          value={defaultLocale}
          onValueChange={(value) =>
            setDefaultLocale(value as CompanyRecord["defaultLocale"])
          }
        >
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
      </div>
      <div className="flex flex-wrap gap-2 pt-1">
        <Button type="submit" disabled={saving}>
          {saving ? "Saving…" : "Save profile"}
        </Button>
      </div>
      {status ? <p className="text-sm text-primary">{status}</p> : null}
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
    </form>
  );
}
