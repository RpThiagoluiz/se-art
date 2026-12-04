import { getHealthStatus } from "@/server/modules/health/health.service";

// Docker's HEALTHCHECK and the CI pipeline call this to know the app is up.
export const dynamic = "force-dynamic";

export function GET() {
  return Response.json(getHealthStatus(), {
    headers: { "Cache-Control": "no-store" },
  });
}
