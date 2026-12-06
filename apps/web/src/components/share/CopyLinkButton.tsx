"use client";

import { useState } from "react";
import styles from "../company/forms.module.css";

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
    <button
      type="button"
      className={styles.buttonSecondary}
      onClick={() => void copy()}
      title={path}
    >
      {status ?? label}
    </button>
  );
}
