import "dotenv/config";
import { buildApp, prisma } from "./index.js";
import { closeRedisClient } from "./infrastructure/redis.js";

const app = buildApp();

const port = Number(process.env.PORT) || 3001;
const host = process.env.HOST ?? "0.0.0.0";

app.listen({ port, host }, (err) => {
  if (err) {
    app.log.error(err);
    process.exit(1);
  }
  app.log.info(`Server listening at http://${host}:${port}`);
});

async function gracefulShutdown(signal: string): Promise<void> {
  app.log.info(`${signal} received, shutting down gracefully`);
  await app.close();
  await closeRedisClient();
  await prisma.$disconnect();
  process.exit(0);
}

process.on("SIGTERM", () => gracefulShutdown("SIGTERM"));
process.on("SIGINT", () => gracefulShutdown("SIGINT"));
