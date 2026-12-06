import { loadDbEnv } from "../src/load-env";

loadDbEnv();

if (!process.env.DATABASE_URL) {
  console.error(
    "DATABASE_URL is required. Set it in the monorepo root .env.local (see .env.example) or export it in your shell. Docs: docs/deploy.md",
  );
  process.exit(1);
}
