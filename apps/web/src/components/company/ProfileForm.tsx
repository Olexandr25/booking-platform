"use client";

import { useState } from "react";
import type { CompanyRecord } from "@/lib/data/types";
import styles from "./forms.module.css";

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
    <form className={styles.stack} onSubmit={onSubmit}>
      <div className={styles.field}>
        <label htmlFor="company-name">Company name</label>
        <input
          id="company-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
        />
      </div>
      <div className={styles.field}>
        <label htmlFor="company-slug">Public slug</label>
        <input
          id="company-slug"
          value={slug}
          onChange={(e) => setSlug(e.target.value)}
          pattern="[a-z0-9]+(?:-[a-z0-9]+)*"
          required
        />
        <p className={styles.muted}>Booking link: /book/{slug || "…"}</p>
      </div>
      <div className={styles.field}>
        <label htmlFor="company-locale">Default locale</label>
        <select
          id="company-locale"
          value={defaultLocale}
          onChange={(e) =>
            setDefaultLocale(e.target.value as CompanyRecord["defaultLocale"])
          }
        >
          {locales.map((locale) => (
            <option key={locale} value={locale}>
              {locale}
            </option>
          ))}
        </select>
      </div>
      <div className={styles.actions}>
        <button className={styles.button} type="submit" disabled={saving}>
          {saving ? "Saving…" : "Save profile"}
        </button>
      </div>
      {status ? <p className={styles.status}>{status}</p> : null}
      {error ? <p className={styles.error}>{error}</p> : null}
    </form>
  );
}
