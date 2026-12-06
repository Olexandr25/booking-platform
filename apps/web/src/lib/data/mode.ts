import type { DataSourceMode } from "./types";

export function getDataSourceMode(): DataSourceMode {
  return process.env.DATABASE_URL ? "postgres" : "memory-mock";
}

export function isMemoryMockMode(): boolean {
  return getDataSourceMode() === "memory-mock";
}
