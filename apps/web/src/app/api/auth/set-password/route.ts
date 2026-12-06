import { setPasswordInputSchema } from "@booking/domain";
import { ZodError } from "zod";
import { fromZodError, jsonError, jsonOk, readJson } from "@/lib/api/http";
import { createSession } from "@/lib/auth/session";
import { setPasswordFromToken } from "@/lib/data/auth-repo";

export async function POST(request: Request) {
  try {
    const body = await readJson<unknown>(request);
    const input = setPasswordInputSchema.parse(body);
    const { session } = await setPasswordFromToken(input);
    await createSession(session);
    return jsonOk({ ok: true, session });
  } catch (error) {
    if (error instanceof ZodError) return fromZodError(error);
    return jsonError("auth_set_password_failed", (error as Error).message, 400);
  }
}
