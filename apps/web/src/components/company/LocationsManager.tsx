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
import { useTranslations } from "next-intl";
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
  const t = useTranslations("company.location");
  const tCommon = useTranslations("common");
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
      setStatus(values.id ? t("updated") : t("created"));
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
      setStatus(t("activeSet", { name: result.location.name }));
      router.refresh();
    } catch (err) {
      setError((err as Error).message);
    }
  }

  return (
    <div className="grid gap-4">
      <p className="m-0 text-sm text-muted-foreground">{t("intro")}</p>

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
                          : t("noAddress")}
                        {" · "}
                        {location.timezone}
                      </CardDescription>
                    </div>
                    {isActive ? (
                      <span className="rounded-md border border-primary/40 bg-accent px-2 py-1 text-xs font-medium text-accent-foreground">
                        {t("activeBadge")}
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
                    {tCommon("edit")}
                  </Button>
                  {!isActive ? (
                    <Button
                      type="button"
                      size="sm"
                      disabled={busy}
                      onClick={() => void setActive(location.id)}
                    >
                      {t("setActive")}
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
          {t("add")}
        </Button>
      </div>

      {draftMode ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              {draftMode === "edit" ? t("editTitle") : t("newTitle")}
            </CardTitle>
            <CardDescription>
              {draftMode === "edit" ? t("editHint") : t("newHint")}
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
                <Label htmlFor="loc-name">{t("name")}</Label>
                <Input
                  id="loc-name"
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
                <Label htmlFor="loc-address">{t("address")}</Label>
                <Textarea
                  id="loc-address"
                  rows={3}
                  {...form.register("address")}
                />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="loc-timezone">{t("timezone")}</Label>
                <Input
                  id="loc-timezone"
                  className="h-10"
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
                <Button type="submit" disabled={busy} className="min-h-10">
                  {busy ? tCommon("saving") : tCommon("save")}
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  disabled={busy}
                  className="min-h-10"
                  onClick={form.handleSubmit((values) =>
                    void saveDraft(values, true),
                  )}
                >
                  {t("saveActive")}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  disabled={busy}
                  className="min-h-10"
                  onClick={() => setDraftMode(null)}
                >
                  {tCommon("cancel")}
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
