import { describe, expect, it, afterAll, beforeAll } from "vitest";
import { Queue, Worker, type Job } from "bullmq";
import { buildApp } from "./index.js";
import { prisma } from "./infrastructure/prisma.js";
import { checkRedisConnection, getRedisClient, closeRedisClient } from "./infrastructure/redis.js";

let app: ReturnType<typeof buildApp>;

beforeAll(async () => {
  app = buildApp();
});

afterAll(async () => {
  await closeRedisClient();
  await prisma.$disconnect();
});

describe("Infrastructure — PostgreSQL connectivity", () => {
  it("should execute SELECT 1 successfully", async () => {
    const result = await prisma.$queryRaw<{ ok?: number }[]> `SELECT 1 AS ok`;
    expect(Array.isArray(result)).toBe(true);
    expect(result.length).toBeGreaterThan(0);
    expect(result[0]?.ok).toBe(1);
  });

  it("should report database connected via health endpoint", async () => {
    const res = await app.inject({
      method: "GET",
      url: "/api/health/db",
    });
    expect(res.statusCode).toBe(200);
    const body = res.json() as { database: string; connected: boolean; timestamp: string };
    expect(body.database).toBe("postgresql");
    expect(body.connected).toBe(true);
    expect(typeof body.timestamp).toBe("string");
  });
});

describe("Infrastructure — Redis connectivity", () => {
  it("should ping Redis successfully", async () => {
    const connected = await checkRedisConnection();
    expect(connected).toBe(true);
  });

  it("should report redis connected via health endpoint", async () => {
    const res = await app.inject({
      method: "GET",
      url: "/api/health/redis",
    });
    expect(res.statusCode).toBe(200);
    const body = res.json() as { redis: string; connected: boolean; timestamp: string };
    expect(body.redis).toBe("redis");
    expect(body.connected).toBe(true);
    expect(typeof body.timestamp).toBe("string");
  });
});

describe("Infrastructure — BullMQ job processing", () => {
  it("should create, process, and complete a test job", async () => {
    const QUEUE_NAME = `healthmex-test-${Date.now()}`;
    const REDIS_HOST = process.env.REDIS_HOST ?? "localhost";
    const REDIS_PORT = Number(process.env.REDIS_PORT ?? 6380);

    const queue = new Queue(QUEUE_NAME, {
      connection: { host: REDIS_HOST, port: REDIS_PORT },
    });
    const results: string[] = [];
    let resolved = false;

    const worker = new Worker(
      QUEUE_NAME,
      async (job: Job) => {
        results.push(`processed:${job.id}:${job.name}`);
        resolved = true;
      },
      {
        connection: { host: REDIS_HOST, port: REDIS_PORT },
        concurrency: 1,
      },
    );

    try {
      await worker.waitUntilReady();

      await queue.add("test-job", { payload: "hello" }, { jobId: "test-job-001" });

      // Wait up to 10 seconds for the job to be processed
      for (let i = 0; i < 100; i++) {
        await new Promise((resolve) => setTimeout(resolve, 100));
        if (resolved) break;
      }

      expect(results.length).toBeGreaterThan(0);
      expect(results[0]).toContain("processed:test-job-001");
    } finally {
      await worker.close();
      await queue.close();
    }
  }, 15000);
});

describe("Infrastructure — connection lifecycle", () => {
  it("should close Redis connections gracefully", async () => {
    const client = getRedisClient();
    await client.ping();
    await closeRedisClient();
    getRedisClient();
  });
});
