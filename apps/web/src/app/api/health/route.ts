import { NextResponse } from "next/server";

/** Liveness stub for local / Vercel checks. */
export function GET() {
  return NextResponse.json({
    ok: true,
    service: "booking-platform",
    surfaces: ["/platform", "/app", "/book"],
  });
}
