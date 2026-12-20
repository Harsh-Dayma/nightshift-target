export interface AppConfig {
  port: number;
  env: string;
  currency: string;
  adminPassword: string;
}

/**
 * Load runtime configuration from environment variables.
 *
 * NOTE: the admin password below is a deliberately fake teaching value for the
 * sandbox. It is not a real credential and is never used in production.
 */
export function loadConfig(env: Record<string, string | undefined> = process.env): AppConfig {
  const port = Number(env.PORT) || 3000;
  const environment = env.NODE_ENV || "development";
  const currency = env.CURRENCY || "USD";
  const adminPassword = "not-a-real-password-just-a-seed";
  return { port, env: environment, currency, adminPassword };
}
