import {
  accessDenyCompanyInputSchema,
  reactivateCompanyInputSchema,
  setSubscriptionEndDateInputSchema,
  suspendCompanyInputSchema,
} from "@booking/domain";
import { ZodError } from "zod";
import { fromZodError, jsonError, jsonOk, readJson } from "@/lib/api/http";
import {
  accessDenyCompany,
  platformAccessCopy,
  reactivateCompany,
  setSubscriptionEndDate,
  suspendCompany,
} from "@/lib/data/platform-repo";

type Ctx = { params: Promise<{ companyId: string }> };

export async function PATCH(request: Request, context: Ctx) {
  const { companyId } = await context.params;
  try {
    const body = (await readJson<Record<string, unknown>>(request)) ?? {};
    const action = String(body.action ?? "");

    if (action === "set_end_date") {
      const input = setSubscriptionEndDateInputSchema.parse({
        ...body,
        companyId,
      });
      const row = await setSubscriptionEndDate(input);
      return jsonOk({ ok: true, company: { ...row, copy: platformAccessCopy(row) } });
    }

    if (action === "suspend") {
      const input = suspendCompanyInputSchema.parse({ ...body, companyId });
      const row = await suspendCompany(input);
      return jsonOk({ ok: true, company: { ...row, copy: platformAccessCopy(row) } });
    }

    if (action === "reactivate") {
      const input = reactivateCompanyInputSchema.parse({ ...body, companyId });
      const row = await reactivateCompany(input);
      return jsonOk({ ok: true, company: { ...row, copy: platformAccessCopy(row) } });
    }

    if (action === "access_deny") {
      const input = accessDenyCompanyInputSchema.parse({ ...body, companyId });
      const row = await accessDenyCompany(input);
      return jsonOk({ ok: true, company: { ...row, copy: platformAccessCopy(row) } });
    }

    return jsonError(
      "unknown_action",
      "action must be set_end_date | suspend | reactivate | access_deny",
      400,
    );
  } catch (error) {
    if (error instanceof ZodError) return fromZodError(error);
    return jsonError("subscription_update_failed", (error as Error).message, 400);
  }
}
