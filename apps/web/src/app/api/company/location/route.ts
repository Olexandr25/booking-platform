import { updateActiveLocationInputSchema } from "@booking/domain";
import { ZodError } from "zod";
import { fromZodError, jsonError, jsonOk, readJson } from "@/lib/api/http";
import {
  getCompanyBundle,
  updateActiveLocation,
} from "@/lib/data/company-repo";

export async function GET() {
  const bundle = await getCompanyBundle();
  if (!bundle) return jsonError("company_not_found", "Company not found", 404);
  return jsonOk({
    ok: true,
    location: bundle.location,
    locations: bundle.locations,
  });
}

/** Updates fields on the currently active location. */
export async function PATCH(request: Request) {
  try {
    const body = await readJson<unknown>(request);
    const input = updateActiveLocationInputSchema.parse(body);
    const location = await updateActiveLocation(input);
    return jsonOk({ ok: true, location });
  } catch (error) {
    if (error instanceof ZodError) return fromZodError(error);
    return jsonError("location_update_failed", (error as Error).message, 500);
  }
}
