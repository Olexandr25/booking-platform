"use client";

import { useState } from "react";
import { Button } from "@booking/ui";

/** Copy an absolute deep link to the clipboard. */
export function CopyLinkButton({
  path,
  label = "Copy link",
}: {
  path: string;
  label?: string;
}) {
  const [status, setStatus] = useState<string | null>(null);

  async function copy() {
    const origin =
      typeof window !== "undefined" ? window.location.origin : "";
    const url = `${origin}${path.startsWith("/") ? path : `/${path}`}`;
    try {
      await navigator.clipboard.writeText(url);
      setStatus("Copied");
      window.setTimeout(() => setStatus(null), 1600);
    } catch {
      setStatus("Copy failed");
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
      {status ?? label}
    </Button>
  );
}
