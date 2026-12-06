import { defineConfig } from "drizzle-kit";
import { loadDbEnv } from "./src/load-env";

loadDbEnv();

const url = process.env.DATABASE_URL;

export default defineConfig({
  schema: "./src/schema/index.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: {
    // generate works without a live DB; migrate/push/studio need a real URL.
    url: url ?? "postgresql://localhost:5432/booking",
  },
  strict: true,
  verbose: true,
});
