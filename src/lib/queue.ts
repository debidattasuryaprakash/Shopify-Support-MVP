import net from "node:net";
import { Queue } from "bullmq";

import { env } from "@/lib/env";
import { logger } from "@/lib/logger";
import { QueueName, queueNames } from "@/lib/queue-jobs";

const REDIS_CHECK_TTL_MS = 15_000;

let lastRedisCheck:
  | {
      checkedAt: number;
      available: boolean;
    }
  | null = null;

function getRedisSocketConfig() {
  const url = new URL(env.REDIS_URL);

  return {
    host: url.hostname,
    port: Number(url.port || "6379")
  };
}

async function isRedisAvailable() {
  const now = Date.now();

  if (lastRedisCheck && now - lastRedisCheck.checkedAt < REDIS_CHECK_TTL_MS) {
    return lastRedisCheck.available;
  }

  const { host, port } = getRedisSocketConfig();

  const available = await new Promise<boolean>((resolve) => {
    const socket = new net.Socket();

    const finish = (result: boolean) => {
      socket.removeAllListeners();
      socket.destroy();
      resolve(result);
    };

    socket.setTimeout(400);
    socket.once("connect", () => finish(true));
    socket.once("timeout", () => finish(false));
    socket.once("error", () => finish(false));
    socket.connect(port, host);
  });

  lastRedisCheck = {
    checkedAt: now,
    available
  };

  return available;
}

function createQueue(name: QueueName) {
  return new Queue(name, {
    connection: {
      url: env.REDIS_URL
    }
  });
}

export async function enqueueJob<T>(queueName: QueueName, jobName: string, data: T, idempotencyKey?: string) {
  const redisAvailable = await isRedisAvailable();

  if (!redisAvailable) {
    logger.warn("Redis unavailable; skipping queue and falling back to inline processing.", {
      queueName
    });
    return false;
  }

  try {
    const queue = createQueue(queueName);
    await queue.add(jobName, data, {
      jobId: idempotencyKey,
      attempts: queueName === queueNames.webhookRetries ? 5 : 3,
      backoff: queueName === queueNames.webhookRetries ? { type: "exponential", delay: 2_000 } : { type: "exponential", delay: 1_000 },
      removeOnComplete: 100,
      removeOnFail: 100
    });
    await queue.close();
    return true;
  } catch (error) {
    lastRedisCheck = {
      checkedAt: Date.now(),
      available: false
    };
    logger.warn("Queue unavailable; falling back to inline processing.", {
      queueName,
      error: error instanceof Error ? error.message : String(error)
    });
    return false;
  }
}
