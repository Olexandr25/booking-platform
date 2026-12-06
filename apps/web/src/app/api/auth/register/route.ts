import { registerInputSchema } from "@booking/domain";
import { ZodError } from "zod";
import { fromZodError, jsonError, jsonOk, readJson } from "@/lib/api/http";
import { createSession } from "@/lib/auth/session";
import { registerUser } from "@/lib/data/auth-repo";

export async function POST(request: Request) {
  try {
    const body = await readJson<unknown>(request);
    const input = registerInputSchema.parse(body);
    const { session } = await registerUser(input);
    await createSession(session);
    return jsonOk({ ok: true, session }, { status: 201 });
  } catch (error) {
    if (error instanceof ZodError) return fromZodError(error);
    const message = (error as Error).message;
    const status = message.includes("already registered") ? 409 : 400;
    return jsonError("auth_register_failed", message, status);
  }
}
