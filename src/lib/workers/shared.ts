import net from "node:net";
import { Job, Worker } from "bullmq";

import { env } from "@/lib/env";
import { logger } from "@/lib/logger";

async function canConnectToRedis() {
  const url = new URL(env.REDIS_URL);
  const host = url.hostname;
  const port = Number(url.port || "6379");

  return new Promise<boolean>((resolve) => {
    const socket = new net.Socket();

    const finish = (value: boolean) => {
      socket.removeAllListeners();
      socket.destroy();
      resolve(value);
    };

    socket.setTimeout(500);
    socket.once("connect", () => finish(true));
    socket.once("timeout", () => finish(false));
    socket.once("error", () => finish(false));
    socket.connect(port, host);
  });
}

export async function createWorker<T>(queueName: string, processor: (job: Job<T>) => Promise<unknown>) {
  const redisAvailable = await canConnectToRedis();

  if (!redisAvailable) {
    logger.warn("Worker not started because Redis is unavailable.", {
      queueName,
      redisUrl: env.REDIS_URL
    });
    return null;
  }

  const worker = new Worker<T>(queueName, processor, {
    connection: {
      url: env.REDIS_URL
    }
  });

  worker.on("error", (error) => {
    logger.error("Worker connection error", {
      queueName,
      error: error.message
    });
  });

  worker.on("failed", (job, error) => {
    logger.warn("Worker job failed", {
      queueName,
      jobId: job?.id,
      error: error.message
    });
  });

  return worker;
}

export function logWorkerStart(name: string) {
  logger.info("Worker started", { worker: name });
}
