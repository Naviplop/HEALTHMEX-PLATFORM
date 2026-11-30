import { Queue, Worker, type Job } from "bullmq";
import { getRequiredEnv } from "./env.js";

const QUEUE_NAME = "healthmex-test";
const REDIS_HOST = getRequiredEnv("REDIS_HOST");
const REDIS_PORT = Number(getRequiredEnv("REDIS_PORT"));

export function getTestQueue(): Queue {
  return new Queue(QUEUE_NAME, {
    connection: {
      host: REDIS_HOST,
      port: REDIS_PORT,
    },
    defaultJobOptions: {
      attempts: 3,
      backoff: {
        type: "exponential",
        delay: 1000,
      },
      removeOnComplete: 10,
      removeOnFail: 5,
    },
  });
}

export function getTestWorker(
  processor: (job: Job) => Promise<void>,
): Worker {
  return new Worker(QUEUE_NAME, processor, {
    connection: {
      host: REDIS_HOST,
      port: REDIS_PORT,
    },
    concurrency: 1,
  });
}

export async function closeTestQueue(queue: Queue): Promise<void> {
  await queue.close();
}

export async function closeTestWorker(worker: Worker): Promise<void> {
  await worker.close();
}
