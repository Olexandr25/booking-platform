import { NextResponse } from "next/server";
import { describeDataMode } from "@/lib/data/company-repo";

/** Liveness stub for local / Vercel checks. */
export function GET() {
  return NextResponse.json({
    ok: true,
    service: "booking-platform",
    surfaces: ["/platform", "/app", "/book"],
    dataSource: describeDataMode(),
  });
}
