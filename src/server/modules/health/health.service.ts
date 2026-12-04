import packageJson from "../../../../package.json";

export interface HealthStatus {
  status: "ok";
  /** Application version from package.json. */
  version: string;
  /** Whole seconds since the server process started. */
  uptimeSeconds: number;
  /** Server time, ISO 8601 in UTC. */
  timestamp: string;
}

interface HealthOptions {
  now?: Date;
  uptimeSeconds?: number;
}

/** Liveness only: there are no external dependencies (database, queue) to check. */
export function getHealthStatus({
  now = new Date(),
  uptimeSeconds = process.uptime(),
}: HealthOptions = {}): HealthStatus {
  return {
    status: "ok",
    version: packageJson.version,
    uptimeSeconds: Math.floor(uptimeSeconds),
    timestamp: now.toISOString(),
  };
}
