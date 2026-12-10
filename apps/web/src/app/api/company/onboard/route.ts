import { onboardCompanyInputSchema } from "@booking/domain";
import { ZodError } from "zod";
import { fromZodError, jsonError, jsonOk, readJson } from "@/lib/api/http";
import { createSession, getSession } from "@/lib/auth/session";
import { getSessionSnapshot } from "@/lib/data/auth-repo";
import { onboardOwnerCompany } from "@/lib/data/company-repo";

export async function POST(request: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return jsonError("unauthorized", "Sign in required", 401);
    }
    if (session.companyId) {
      return jsonError("already_onboarded", "You already have a company", 409);
    }

    const body = await readJson<unknown>(request);
    const input = onboardCompanyInputSchema.parse(body);
    const company = await onboardOwnerCompany(session.userId, input);
    const refreshed = await getSessionSnapshot(session);
    if (refreshed) {
      await createSession(refreshed);
    }

    return jsonOk({ ok: true, company }, { status: 201 });
  } catch (error) {
    if (error instanceof ZodError) return fromZodError(error);
    const message = (error as Error).message;
    const status = message.includes("already") ? 409 : 400;
    return jsonError("company_onboard_failed", message, status);
  }
}
