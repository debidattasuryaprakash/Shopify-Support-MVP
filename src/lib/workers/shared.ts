import { Job, Worker } from "bullmq";

import { env } from "@/lib/env";
import { logger } from "@/lib/logger";

export function createWorker<T>(queueName: string, processor: (job: Job<T>) => Promise<unknown>) {
  return new Worker<T>(queueName, processor, {
    connection: {
      url: env.REDIS_URL
    }
  });
}

export function logWorkerStart(name: string) {
  logger.info("Worker started", { worker: name });
}
