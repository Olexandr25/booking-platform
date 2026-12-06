"use client";

import { useState } from "react";
import type { LocationRecord } from "@/lib/data/types";
import styles from "./forms.module.css";

export function LocationForm({ initial }: { initial: LocationRecord }) {
  const [name, setName] = useState(initial.name);
  const [address, setAddress] = useState(initial.address ?? "");
  const [timezone, setTimezone] = useState(initial.timezone);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    setStatus(null);
    setError(null);
    try {
      const res = await fetch("/api/company/location", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          name,
          address: address || null,
          timezone,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message ?? "Save failed");
      setStatus("Active location saved.");
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className={styles.stack} onSubmit={onSubmit}>
      <p className={styles.muted}>
        v1 UI edits the single active location. Multi-location stays in the
        model only.
      </p>
      <div className={styles.field}>
        <label htmlFor="location-name">Location name</label>
        <input
          id="location-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
        />
      </div>
      <div className={styles.field}>
        <label htmlFor="location-address">Address</label>
        <textarea
          id="location-address"
          value={address}
          onChange={(e) => setAddress(e.target.value)}
          rows={3}
        />
      </div>
      <div className={styles.field}>
        <label htmlFor="location-timezone">Timezone</label>
        <input
          id="location-timezone"
          value={timezone}
          onChange={(e) => setTimezone(e.target.value)}
          required
        />
      </div>
      <div className={styles.actions}>
        <button className={styles.button} type="submit" disabled={saving}>
          {saving ? "Saving…" : "Save location"}
        </button>
      </div>
      {status ? <p className={styles.status}>{status}</p> : null}
      {error ? <p className={styles.error}>{error}</p> : null}
    </form>
  );
}
