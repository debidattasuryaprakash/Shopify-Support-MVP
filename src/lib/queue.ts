import { Queue } from "bullmq";

import { env } from "@/lib/env";
import { logger } from "@/lib/logger";
import { QueueName } from "@/lib/queue-jobs";

function createQueue(name: QueueName) {
  return new Queue(name, {
    connection: {
      url: env.REDIS_URL
    }
  });
}

export async function enqueueJob<T>(queueName: QueueName, jobName: string, data: T, idempotencyKey?: string) {
  try {
    const queue = createQueue(queueName);
    await queue.add(jobName, data, {
      jobId: idempotencyKey,
      removeOnComplete: 100,
      removeOnFail: 100
    });
    return true;
  } catch (error) {
    logger.warn("Queue unavailable; falling back to inline processing.", {
      queueName,
      error: error instanceof Error ? error.message : String(error)
    });
    return false;
  }
}
