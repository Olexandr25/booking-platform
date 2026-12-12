import {
  setCompanyActiveInputSchema,
  updatePlatformCompanyInputSchema,
} from "@booking/domain";
import { ZodError } from "zod";
import { fromZodError, jsonError, jsonOk, readJson } from "@/lib/api/http";
import {
  platformAccessCopy,
  setCompanyActive,
  updatePlatformCompany,
} from "@/lib/data/platform-repo";

type Ctx = { params: Promise<{ companyId: string }> };

export async function PATCH(request: Request, context: Ctx) {
  const { companyId } = await context.params;
  try {
    const body = (await readJson<Record<string, unknown>>(request)) ?? {};
    const action = String(body.action ?? "update");

    if (action === "update") {
      const input = updatePlatformCompanyInputSchema.parse({
        ...body,
        companyId,
      });
      const row = await updatePlatformCompany(input);
      return jsonOk({
        ok: true,
        company: { ...row, copy: platformAccessCopy(row) },
      });
    }

    if (action === "set_active") {
      const input = setCompanyActiveInputSchema.parse({
        ...body,
        companyId,
      });
      const row = await setCompanyActive(input);
      return jsonOk({
        ok: true,
        company: { ...row, copy: platformAccessCopy(row) },
      });
    }

    return jsonError(
      "unknown_action",
      "action must be update | set_active",
      400,
    );
  } catch (error) {
    if (error instanceof ZodError) return fromZodError(error);
    return jsonError("company_update_failed", (error as Error).message, 400);
  }
}
