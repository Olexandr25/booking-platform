import { existsSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { config } from "dotenv";

/**
 * Load DATABASE_URL (and friends) from monorepo root `.env.local` / `.env`.
 * Safe to call from drizzle-kit and seed — never invents secret values.
 */
export function loadDbEnv(): void {
  const here = dirname(fileURLToPath(import.meta.url));
  const repoRoot = resolve(here, "../../..");
  const candidates = [
    resolve(repoRoot, ".env.local"),
    resolve(repoRoot, ".env"),
    resolve(process.cwd(), ".env.local"),
    resolve(process.cwd(), ".env"),
  ];

  for (const path of candidates) {
    if (existsSync(path)) {
      config({ path, override: false });
    }
  }
}
