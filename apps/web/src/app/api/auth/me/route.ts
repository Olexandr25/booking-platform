import { jsonError, jsonOk } from "@/lib/api/http";
import { getSession } from "@/lib/auth/session";
import { demoAuthHints, getSessionSnapshot } from "@/lib/data/auth-repo";
import { isMemoryMockMode } from "@/lib/data/mode";

export async function GET() {
  const session = await getSession();
  if (!session) {
    return jsonError("unauthorized", "Not signed in", 401, {
      demoHints: isMemoryMockMode() ? demoAuthHints() : undefined,
    });
  }

  const snapshot = await getSessionSnapshot(session);
  return jsonOk({
    ok: true,
    session: snapshot ?? session,
    dataMode: isMemoryMockMode() ? "memory-mock" : "postgres",
  });
}
