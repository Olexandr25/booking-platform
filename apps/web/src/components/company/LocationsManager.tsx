"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  Label,
} from "@booking/ui";
import type { LocationRecord } from "@/lib/data/types";

type Draft = {
  id?: string;
  name: string;
  address: string;
  timezone: string;
};

function emptyDraft(timezone = "Europe/Kyiv"): Draft {
  return { name: "", address: "", timezone };
}

type Props = {
  initialLocations: LocationRecord[];
  activeLocationId: string;
};

export function LocationsManager({
  initialLocations,
  activeLocationId,
}: Props) {
  const router = useRouter();
  const [locations, setLocations] = useState(initialLocations);
  const [activeId, setActiveId] = useState(activeLocationId);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  function beginCreate() {
    const active = locations.find((loc) => loc.id === activeId);
    setDraft(emptyDraft(active?.timezone ?? "Europe/Kyiv"));
    setStatus(null);
    setError(null);
  }

  function beginEdit(location: LocationRecord) {
    setDraft({
      id: location.id,
      name: location.name,
      address: location.address ?? "",
      timezone: location.timezone,
    });
    setStatus(null);
    setError(null);
  }

  async function saveDraft(makeActive = false) {
    if (!draft) return;
    setBusy(true);
    setError(null);
    setStatus(null);
    try {
      const res = await fetch("/api/company/locations", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          id: draft.id,
          name: draft.name,
          address: draft.address || null,
          timezone: draft.timezone,
          makeActive,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message ?? "Save failed");

      const saved = json.location as LocationRecord;
      setLocations((prev) => {
        const without = prev.filter((loc) => loc.id !== saved.id);
        const next = [...without, saved].map((loc) =>
          makeActive || saved.isActive
            ? { ...loc, isActive: loc.id === saved.id }
            : loc.id === saved.id
              ? saved
              : loc,
        );
        return next.sort((a, b) => a.name.localeCompare(b.name));
      });
      if (makeActive || saved.isActive) setActiveId(saved.id);
      setDraft(null);
      setStatus(draft.id ? "Location updated." : "Location created.");
      router.refresh();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function setActive(locationId: string) {
    if (locationId === activeId) return;
    setBusy(true);
    setError(null);
    setStatus(null);
    try {
      const res = await fetch("/api/company/locations", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ id: locationId }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message ?? "Could not activate");
      const activated = json.location as LocationRecord;
      setActiveId(activated.id);
      setLocations((prev) =>
        prev.map((loc) => ({
          ...loc,
          isActive: loc.id === activated.id,
        })),
      );
      setStatus(`Active location: ${activated.name}`);
      router.refresh();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid gap-4">
      <p className="m-0 text-sm text-muted-foreground">
        Manage every branch. Services, staff, hours, and the public book link
        follow the active location.
      </p>

      <ul className="m-0 grid list-none gap-3 p-0">
        {locations.map((location) => {
          const isActive = location.id === activeId;
          return (
            <li key={location.id}>
              <Card>
                <CardHeader className="pb-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="grid gap-1">
                      <CardTitle className="text-base">
                        {location.name}
                      </CardTitle>
                      <CardDescription>
                        {location.address?.trim()
                          ? location.address
                          : "No address yet"}
                        {" · "}
                        {location.timezone}
                      </CardDescription>
                    </div>
                    {isActive ? (
                      <span className="rounded-md border border-primary/40 bg-accent px-2 py-1 text-xs font-medium text-accent-foreground">
                        Active
                      </span>
                    ) : null}
                  </div>
                </CardHeader>
                <CardContent className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={busy}
                    onClick={() => beginEdit(location)}
                  >
                    Edit
                  </Button>
                  {!isActive ? (
                    <Button
                      type="button"
                      size="sm"
                      disabled={busy}
                      onClick={() => void setActive(location.id)}
                    >
                      Set active
                    </Button>
                  ) : null}
                </CardContent>
              </Card>
            </li>
          );
        })}
      </ul>

      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          variant="secondary"
          disabled={busy || draft !== null}
          onClick={beginCreate}
        >
          Add location
        </Button>
      </div>

      {draft ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              {draft.id ? "Edit location" : "New location"}
            </CardTitle>
            <CardDescription>
              {draft.id
                ? "Update this branch. Optionally make it active after save."
                : "Create another branch. Leave inactive until you are ready."}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form
              className="grid gap-3.5"
              onSubmit={(event) => {
                event.preventDefault();
                void saveDraft(false);
              }}
            >
              <div className="grid gap-1.5">
                <Label htmlFor="loc-name">Name</Label>
                <Input
                  id="loc-name"
                  value={draft.name}
                  onChange={(e) =>
                    setDraft((prev) =>
                      prev ? { ...prev, name: e.target.value } : prev,
                    )
                  }
                  required
                />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="loc-address">Address</Label>
                <textarea
                  id="loc-address"
                  value={draft.address}
                  onChange={(e) =>
                    setDraft((prev) =>
                      prev ? { ...prev, address: e.target.value } : prev,
                    )
                  }
                  rows={3}
                  className="flex min-h-[80px] w-full rounded-md border border-input bg-card px-3 py-2 text-sm text-foreground shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-55 ring-offset-background"
                />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="loc-timezone">Timezone</Label>
                <Input
                  id="loc-timezone"
                  value={draft.timezone}
                  onChange={(e) =>
                    setDraft((prev) =>
                      prev ? { ...prev, timezone: e.target.value } : prev,
                    )
                  }
                  required
                />
              </div>
              <div className="flex flex-wrap gap-2 pt-1">
                <Button type="submit" disabled={busy}>
                  {busy ? "Saving…" : "Save"}
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  disabled={busy}
                  onClick={() => void saveDraft(true)}
                >
                  Save & set active
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  disabled={busy}
                  onClick={() => setDraft(null)}
                >
                  Cancel
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      ) : null}

      {status ? <p className="m-0 text-sm text-primary">{status}</p> : null}
      {error ? <p className="m-0 text-sm text-destructive">{error}</p> : null}
    </div>
  );
}
