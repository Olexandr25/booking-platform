import { upsertStaffInputSchema } from "@booking/domain";
import { ZodError } from "zod";
import { fromZodError, jsonError, jsonOk, readJson } from "@/lib/api/http";
import {
  deleteStaffMember,
  getCompanyBundle,
  upsertStaffMember,
} from "@/lib/data/company-repo";

export async function GET() {
  const bundle = await getCompanyBundle();
  if (!bundle) return jsonError("company_not_found", "Company not found", 404);
  return jsonOk({
    ok: true,
    staff: bundle.staff,
    services: bundle.services,
  });
}

export async function POST(request: Request) {
  try {
    const body = await readJson<unknown>(request);
    const input = upsertStaffInputSchema.parse(body);
    const member = await upsertStaffMember(input);
    return jsonOk({ ok: true, staff: member }, { status: input.id ? 200 : 201 });
  } catch (error) {
    if (error instanceof ZodError) return fromZodError(error);
    return jsonError("staff_upsert_failed", (error as Error).message, 500);
  }
}

export async function DELETE(request: Request) {
  const id = new URL(request.url).searchParams.get("id");
  if (!id) return jsonError("missing_id", "Query param id is required", 400);
  try {
    await deleteStaffMember(id);
    return jsonOk({ ok: true });
  } catch (error) {
    return jsonError("staff_delete_failed", (error as Error).message, 500);
  }
}
