import "server-only";
import { z } from "zod";

// Server environment, validated once at startup so a bad value fails fast with a clear
// message instead of changing behavior silently. Read variables through `env`, never
// through `process.env` directly. See docs/technical/environment-variables.md.
const envSchema = z.object({
  // Accepts true/false, 1/0, yes/no, on/off (case-insensitive). Anything else is an error.
  // Defaults to false: loading sample data is opt-in.
  SEED_TASKS: z.stringbool().default(false),
});

export type Env = z.infer<typeof envSchema>;

export function parseEnv(source: Record<string, string | undefined>): Env {
  const result = envSchema.safeParse(source);
  if (!result.success) {
    throw new Error(
      `Invalid environment variables:\n${z.prettifyError(result.error)}`,
    );
  }
  return result.data;
}

export const env = parseEnv(process.env);
