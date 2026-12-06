import { NextResponse } from "next/server";
import { ZodError } from "zod";

export function jsonOk<T>(data: T, init?: ResponseInit) {
  return NextResponse.json(data, init);
}

export function jsonError(
  code: string,
  message: string,
  status = 400,
  extra?: Record<string, unknown>,
) {
  return NextResponse.json(
    { ok: false, error: code, message, ...extra },
    { status },
  );
}

export function fromZodError(error: ZodError) {
  return jsonError("validation_error", error.flatten().formErrors.join("; ") || "Invalid input", 400, {
    issues: error.flatten(),
  });
}

export async function readJson<T>(request: Request): Promise<T> {
  return (await request.json()) as T;
}
