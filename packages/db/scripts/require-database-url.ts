import { loadDbEnv } from "../src/load-env";

loadDbEnv();

if (!process.env.DATABASE_URL && !process.env.DATABASE_URL_UNPOOLED) {
  console.error(
    "DATABASE_URL (or DATABASE_URL_UNPOOLED) is required. Run `neon deploy` / `neon env pull`, or set it in the monorepo root .env.local (see .env.example). Docs: docs/deploy.md",
  );
  process.exit(1);
}
