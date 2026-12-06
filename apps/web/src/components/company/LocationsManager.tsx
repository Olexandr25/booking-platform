"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { upsertLocationInputSchema } from "@booking/domain";
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  Label,
  Textarea,
} from "@booking/ui";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import type { LocationRecord } from "@/lib/data/types";
import {
  useActivateLocation,
  useCompanyLocations,
  useUpsertLocation,
} from "@/lib/query/company";

const locationFormSchema = upsertLocationInputSchema.omit({ makeActive: true });
type LocationFormValues = z.infer<typeof locationFormSchema>;

type Props = {
  initialLocations: LocationRecord[];
  activeLocationId: string;
};

export function LocationsManager({
  initialLocations,
  activeLocationId,
}: Props) {
  const router = useRouter();
  const [draftMode, setDraftMode] = useState<"create" | "edit" | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const locationsQuery = useCompanyLocations({
    ok: true,
    locations: initialLocations,
    activeLocationId,
  });
  const upsert = useUpsertLocation();
  const activate = useActivateLocation();

  const locations = locationsQuery.data?.locations ?? initialLocations;
  const activeId =
    locationsQuery.data?.activeLocationId ?? activeLocationId;
  const busy =
    upsert.isPending || activate.isPending || locationsQuery.isFetching;

  const form = useForm<LocationFormValues>({
    resolver: zodResolver(locationFormSchema),
    defaultValues: { name: "", address: "", timezone: "Europe/Kyiv" },
  });

  useEffect(() => {
    if (!draftMode) form.reset();
  }, [draftMode, form]);

  function beginCreate() {
    const active = locations.find((loc) => loc.id === activeId);
    form.reset({
      name: "",
      address: "",
      timezone: active?.timezone ?? "Europe/Kyiv",
    });
    setDraftMode("create");
    setStatus(null);
    setError(null);
  }

  function beginEdit(location: LocationRecord) {
    form.reset({
      id: location.id,
      name: location.name,
      address: location.address ?? "",
      timezone: location.timezone,
    });
    setDraftMode("edit");
    setStatus(null);
    setError(null);
  }

  async function saveDraft(values: LocationFormValues, makeActive: boolean) {
    setError(null);
    setStatus(null);
    try {
      await upsert.mutateAsync({
        ...values,
        address: values.address || null,
        makeActive,
      });
      setDraftMode(null);
      setStatus(values.id ? "Location updated." : "Location created.");
      router.refresh();
    } catch (err) {
      setError((err as Error).message);
    }
  }

  async function setActive(locationId: string) {
    if (locationId === activeId) return;
    setError(null);
    setStatus(null);
    try {
      const result = await activate.mutateAsync({ id: locationId });
      setStatus(`Active location: ${result.location.name}`);
      router.refresh();
    } catch (err) {
      setError((err as Error).message);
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
          disabled={busy || draftMode !== null}
          onClick={beginCreate}
        >
          Add location
        </Button>
      </div>

      {draftMode ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              {draftMode === "edit" ? "Edit location" : "New location"}
            </CardTitle>
            <CardDescription>
              {draftMode === "edit"
                ? "Update this branch. Optionally make it active after save."
                : "Create another branch. Leave inactive until you are ready."}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form
              className="grid gap-3.5"
              onSubmit={form.handleSubmit((values) =>
                void saveDraft(values, false),
              )}
              noValidate
            >
              <div className="grid gap-1.5">
                <Label htmlFor="loc-name">Name</Label>
                <Input
                  id="loc-name"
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
                <Label htmlFor="loc-address">Address</Label>
                <Textarea
                  id="loc-address"
                  rows={3}
                  {...form.register("address")}
                />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="loc-timezone">Timezone</Label>
                <Input
                  id="loc-timezone"
                  aria-invalid={!!form.formState.errors.timezone}
                  {...form.register("timezone")}
                />
                {form.formState.errors.timezone ? (
                  <p className="text-sm text-destructive" role="alert">
                    {form.formState.errors.timezone.message}
                  </p>
                ) : null}
              </div>
              <div className="flex flex-wrap gap-2 pt-1">
                <Button type="submit" disabled={busy}>
                  {busy ? "Saving…" : "Save"}
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  disabled={busy}
                  onClick={form.handleSubmit((values) =>
                    void saveDraft(values, true),
                  )}
                >
                  Save & set active
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  disabled={busy}
                  onClick={() => setDraftMode(null)}
                >
                  Cancel
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      ) : null}

      {status ? <p className="m-0 text-sm text-primary">{status}</p> : null}
      {error ? (
        <p className="m-0 text-sm text-destructive" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
