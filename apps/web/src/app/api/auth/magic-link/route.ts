import { magicLinkInputSchema } from "@booking/domain";
import { ZodError } from "zod";
import { fromZodError, jsonError, jsonOk, readJson } from "@/lib/api/http";
import { requestMagicLink } from "@/lib/data/auth-repo";
import { isMemoryMockMode } from "@/lib/data/mode";

export async function POST(request: Request) {
  try {
    const body = await readJson<unknown>(request);
    const input = magicLinkInputSchema.parse(body);
    const result = await requestMagicLink(input);

    return jsonOk({
      ok: true,
      queued: result.queued,
      // Expose path only in memory-mock so local/dev can open the link without email.
      setPasswordPath:
        isMemoryMockMode() && result.setPasswordPath
          ? result.setPasswordPath
          : undefined,
      message:
        "If an account exists for that email, a set-password link was queued.",
    });
  } catch (error) {
    if (error instanceof ZodError) return fromZodError(error);
    return jsonError("auth_magic_link_failed", (error as Error).message, 400);
  }
}
