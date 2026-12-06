/**
 * Helpers for long locale labels (especially DE) on compact /app and /book UI.
 */

export type LabelPair = {
  full: string;
  short?: string;
};

/** Prefer a short form when the full label exceeds `maxChars`. */
export function abbreviateLabel(
  full: string,
  short: string | undefined,
  maxChars = 12,
): string {
  if (!short) return full;
  return full.length > maxChars ? short : full;
}

/** Resolve a message pair `{ full, short? }` for nav / chip density. */
export function resolveLabelPair(
  pair: LabelPair | string,
  opts?: { compact?: boolean; maxChars?: number },
): string {
  if (typeof pair === "string") return pair;
  const maxChars = opts?.maxChars ?? 12;
  if (opts?.compact) {
    return pair.short ?? abbreviateLabel(pair.full, pair.short, maxChars);
  }
  return abbreviateLabel(pair.full, pair.short, maxChars);
}

/** Soft-truncate with ellipsis for overflow-safe titles. */
export function truncateLabel(label: string, maxChars = 18): string {
  const trimmed = label.trim();
  if (trimmed.length <= maxChars) return trimmed;
  if (maxChars <= 1) return "…";
  return `${trimmed.slice(0, Math.max(1, maxChars - 1)).trimEnd()}…`;
}
