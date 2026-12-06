import { replaceAvailabilityInputSchema } from "@booking/domain";
import { ZodError } from "zod";
import { fromZodError, jsonError, jsonOk, readJson } from "@/lib/api/http";
import {
  getCompanyBundle,
  replaceAvailability,
} from "@/lib/data/company-repo";

export async function GET() {
  const bundle = await getCompanyBundle();
  if (!bundle) return jsonError("company_not_found", "Company not found", 404);
  return jsonOk({
    ok: true,
    rules: bundle.rules,
    blockouts: bundle.blockouts,
    staff: bundle.staff,
  });
}

/** Replace weekly rules + blockouts for the company (basic editor). */
export async function PUT(request: Request) {
  try {
    const body = await readJson<unknown>(request);
    const input = replaceAvailabilityInputSchema.parse(body);
    const result = await replaceAvailability(input);
    return jsonOk({ ok: true, ...result });
  } catch (error) {
    if (error instanceof ZodError) return fromZodError(error);
    return jsonError(
      "availability_update_failed",
      (error as Error).message,
      500,
    );
  }
}
