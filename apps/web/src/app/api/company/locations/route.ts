import {
  activateLocationInputSchema,
  upsertLocationInputSchema,
} from "@booking/domain";
import { ZodError } from "zod";
import { fromZodError, jsonError, jsonOk, readJson } from "@/lib/api/http";
import {
  activateLocation,
  getCompanyBundle,
  upsertLocation,
} from "@/lib/data/company-repo";

export async function GET() {
  const bundle = await getCompanyBundle();
  if (!bundle) return jsonError("company_not_found", "Company not found", 404);
  return jsonOk({
    ok: true,
    locations: bundle.locations,
    activeLocationId: bundle.location.id,
  });
}

export async function POST(request: Request) {
  try {
    const body = await readJson<unknown>(request);
    const input = upsertLocationInputSchema.parse(body);
    const location = await upsertLocation(input);
    return jsonOk({ ok: true, location }, { status: input.id ? 200 : 201 });
  } catch (error) {
    if (error instanceof ZodError) return fromZodError(error);
    return jsonError("location_upsert_failed", (error as Error).message, 500);
  }
}

/** Activate a location (exactly one active per company). */
export async function PUT(request: Request) {
  try {
    const body = await readJson<unknown>(request);
    const input = activateLocationInputSchema.parse(body);
    const location = await activateLocation(input);
    return jsonOk({ ok: true, location });
  } catch (error) {
    if (error instanceof ZodError) return fromZodError(error);
    return jsonError("location_activate_failed", (error as Error).message, 500);
  }
}
