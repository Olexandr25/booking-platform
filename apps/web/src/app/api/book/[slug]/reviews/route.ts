import { createReviewInputSchema } from "@booking/domain";
import { ZodError } from "zod";
import { fromZodError, jsonError, jsonOk, readJson } from "@/lib/api/http";
import { createClientReview } from "@/lib/data/review-repo";

type Ctx = { params: Promise<{ slug: string }> };

/** Client leaves a review after a completed booking. */
export async function POST(request: Request, context: Ctx) {
  try {
    const { slug } = await context.params;
    const body = await readJson<unknown>(request);
    const input = createReviewInputSchema.parse(body);
    const result = await createClientReview({ ...input, slug });
    if (!result.ok) {
      return jsonError(result.code, result.message, result.status);
    }
    return jsonOk({ ok: true, review: result.review }, { status: 201 });
  } catch (error) {
    if (error instanceof ZodError) return fromZodError(error);
    return jsonError("review_create_failed", (error as Error).message, 500);
  }
}
