import { getHealthStatus } from "@/server/modules/health/health.service";

// Liveness for Docker's HEALTHCHECK and CI: docs/adr/0013-health-endpoint.md
export const dynamic = "force-dynamic";

export function GET() {
  return Response.json(getHealthStatus(), {
    headers: { "Cache-Control": "no-store" },
  });
}
