import { createCompanyInputSchema } from "@booking/domain";
import { ZodError } from "zod";
import { fromZodError, jsonError, jsonOk, readJson } from "@/lib/api/http";
import { describeDataMode } from "@/lib/data/company-repo";
import {
  createPlatformCompany,
  listPlatformCompanies,
  platformAccessCopy,
} from "@/lib/data/platform-repo";

export async function GET() {
  const companies = await listPlatformCompanies();
  return jsonOk({
    ok: true,
    dataSource: describeDataMode(),
    companies: companies.map((row) => ({
      ...row,
      copy: platformAccessCopy(row),
    })),
  });
}

export async function POST(request: Request) {
  try {
    const body = await readJson<unknown>(request);
    const input = createCompanyInputSchema.parse(body);
    const company = await createPlatformCompany(input);
    return jsonOk(
      {
        ok: true,
        company: {
          ...company,
          copy: platformAccessCopy(company),
        },
        trialDays: 18,
      },
      { status: 201 },
    );
  } catch (error) {
    if (error instanceof ZodError) return fromZodError(error);
    return jsonError("company_create_failed", (error as Error).message, 400);
  }
}
