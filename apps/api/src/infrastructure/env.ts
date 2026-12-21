const requiredEnv = ["DATABASE_URL", "REDIS_URL", "JWT_SECRET", "CURP_ENCRYPTION_KEY", "CURP_HMAC_KEY"];

export function validateEnv(): void {
  const missing = requiredEnv.filter((key) => !process.env[key]);
  if (missing.length > 0) {
    throw new Error(
      `Missing required environment variables: ${missing.join(", ")}. Copy .env.example to .env and fill in the values.`,
    );
  }
}

export function getEnv(key: string): string | undefined {
  return process.env[key];
}

export function getRequiredEnv(key: string): string {
  const value = getEnv(key);
  if (!value) {
    throw new Error(
      `Missing required environment variable: ${key}. Copy .env.example to .env and fill in the values.`,
    );
  }
  return value;
}

export const config = {
  databaseUrl: getRequiredEnv("DATABASE_URL"),
  redisUrl: getRequiredEnv("REDIS_URL"),
  redisPassword: getEnv("REDIS_PASSWORD") ?? undefined,
  jwtSecret: getRequiredEnv("JWT_SECRET"),
  curpEncryptionKey: getRequiredEnv("CURP_ENCRYPTION_KEY"),
  curpHmacKey: getRequiredEnv("CURP_HMAC_KEY"),
  nodeEnv: process.env.NODE_ENV ?? "development",
  port: Number(process.env.PORT) || 3001,
  host: process.env.HOST ?? "0.0.0.0",
  logLevel: process.env.LOG_LEVEL ?? "info",
};
