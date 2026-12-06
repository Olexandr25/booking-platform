"use client";

import { useState } from "react";
import type { LocationRecord } from "@/lib/data/types";
import { Button, Input, Label } from "@booking/ui";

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
    <form className="grid gap-3.5" onSubmit={onSubmit}>
      <p className="text-sm text-muted-foreground">
        v1 UI edits the single active location. Multi-location stays in the
        model only.
      </p>
      <div className="grid gap-1.5">
        <Label htmlFor="location-name">Location name</Label>
        <Input
          id="location-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
        />
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor="location-address">Address</Label>
        <textarea
          id="location-address"
          value={address}
          onChange={(e) => setAddress(e.target.value)}
          rows={3}
          className="flex min-h-[80px] w-full rounded-md border border-input bg-card px-3 py-2 text-sm text-foreground shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-55 ring-offset-background"
        />
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor="location-timezone">Timezone</Label>
        <Input
          id="location-timezone"
          value={timezone}
          onChange={(e) => setTimezone(e.target.value)}
          required
        />
      </div>
      <div className="flex flex-wrap gap-2 pt-1">
        <Button type="submit" disabled={saving}>
          {saving ? "Saving…" : "Save location"}
        </Button>
      </div>
      {status ? <p className="text-sm text-primary">{status}</p> : null}
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
    </form>
  );
}
