import { ZodError } from "zod";
import { fromZodError, jsonError, jsonOk } from "@/lib/api/http";
import { listCompanyReviews } from "@/lib/data/review-repo";

/** Company lists reviews (includes hidden by default for moderation). */
export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const includeHidden = url.searchParams.get("includeHidden") !== "false";
    const result = await listCompanyReviews({ includeHidden });
    if (!result.ok) {
      return jsonError(result.code, result.message, result.status);
    }
    return jsonOk({ ok: true, reviews: result.reviews });
  } catch (error) {
    if (error instanceof ZodError) return fromZodError(error);
    return jsonError("reviews_list_failed", (error as Error).message, 500);
  }
}
