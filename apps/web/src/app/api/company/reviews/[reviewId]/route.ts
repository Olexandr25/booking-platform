import { moderateReviewInputSchema } from "@booking/domain";
import { ZodError } from "zod";
import { fromZodError, jsonError, jsonOk, readJson } from "@/lib/api/http";
import { moderateCompanyReview } from "@/lib/data/review-repo";

type Ctx = { params: Promise<{ reviewId: string }> };

/** Moderation stub: hide / unhide a review. */
export async function PATCH(request: Request, context: Ctx) {
  try {
    const { reviewId } = await context.params;
    const body = await readJson<unknown>(request);
    const patch = moderateReviewInputSchema.parse(body);
    const result = await moderateCompanyReview({ reviewId, patch });
    if (!result.ok) {
      return jsonError(result.code, result.message, result.status);
    }
    return jsonOk({ ok: true, review: result.review });
  } catch (error) {
    if (error instanceof ZodError) return fromZodError(error);
    return jsonError("review_moderate_failed", (error as Error).message, 500);
  }
}
