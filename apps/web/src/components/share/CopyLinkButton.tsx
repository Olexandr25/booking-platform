"use client";

import { Button } from "@booking/ui";
import { useTranslations } from "next-intl";
import { useState } from "react";

/** Copy an absolute deep link to the clipboard. */
export function CopyLinkButton({
  path,
  label,
}: {
  path: string;
  label?: string;
}) {
  const t = useTranslations("common");
  const [status, setStatus] = useState<string | null>(null);
  const buttonLabel = label ?? t("copyLink");

  async function copy() {
    const origin =
      typeof window !== "undefined" ? window.location.origin : "";
    const url = `${origin}${path.startsWith("/") ? path : `/${path}`}`;
    try {
      await navigator.clipboard.writeText(url);
      setStatus(t("copied"));
      window.setTimeout(() => setStatus(null), 1600);
    } catch {
      setStatus(t("copyFailed"));
      window.setTimeout(() => setStatus(null), 2000);
    }
  }

  return (
    <Button
      type="button"
      variant="secondary"
      size="sm"
      onClick={() => void copy()}
      title={path}
    >
      {status ?? buttonLabel}
    </Button>
  );
}
