import { describeDataMode, getCompanyBundle } from "@/lib/data/company-repo";
import { jsonError, jsonOk } from "@/lib/api/http";

export async function GET() {
  const bundle = await getCompanyBundle();
  if (!bundle) {
    return jsonError("company_not_found", "Company not found", 404);
  }

  return jsonOk({
    ok: true,
    dataSource: describeDataMode(),
    ...bundle,
  });
}
