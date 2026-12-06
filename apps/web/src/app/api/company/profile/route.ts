import { updateCompanyProfileInputSchema } from "@booking/domain";
import { ZodError } from "zod";
import { fromZodError, jsonError, jsonOk, readJson } from "@/lib/api/http";
import { getCompanyBundle, updateCompanyProfile } from "@/lib/data/company-repo";

export async function GET() {
  const bundle = await getCompanyBundle();
  if (!bundle) return jsonError("company_not_found", "Company not found", 404);
  return jsonOk({ ok: true, company: bundle.company });
}

export async function PATCH(request: Request) {
  try {
    const body = await readJson<unknown>(request);
    const input = updateCompanyProfileInputSchema.parse(body);
    const company = await updateCompanyProfile(input);
    return jsonOk({ ok: true, company });
  } catch (error) {
    if (error instanceof ZodError) return fromZodError(error);
    return jsonError("profile_update_failed", (error as Error).message, 500);
  }
}
