import { upsertCategoryInputSchema } from "@booking/domain";
import { ZodError } from "zod";
import { fromZodError, jsonError, jsonOk, readJson } from "@/lib/api/http";
import {
  deleteCategory,
  getCompanyBundle,
  upsertCategory,
} from "@/lib/data/company-repo";

export async function GET() {
  const bundle = await getCompanyBundle();
  if (!bundle) return jsonError("company_not_found", "Company not found", 404);
  return jsonOk({ ok: true, categories: bundle.categories });
}

export async function POST(request: Request) {
  try {
    const body = await readJson<unknown>(request);
    const input = upsertCategoryInputSchema.parse(body);
    const category = await upsertCategory(input);
    return jsonOk({ ok: true, category }, { status: input.id ? 200 : 201 });
  } catch (error) {
    if (error instanceof ZodError) return fromZodError(error);
    return jsonError("category_upsert_failed", (error as Error).message, 500);
  }
}

export async function DELETE(request: Request) {
  const id = new URL(request.url).searchParams.get("id");
  if (!id) return jsonError("missing_id", "Query param id is required", 400);
  try {
    await deleteCategory(id);
    return jsonOk({ ok: true });
  } catch (error) {
    return jsonError("category_delete_failed", (error as Error).message, 500);
  }
}
