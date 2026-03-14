import { Job } from "bullmq";

import { logger } from "@/lib/logger";
import { queueNames, type WebhookRetryJob } from "@/lib/queue-jobs";
import { createWorker, logWorkerStart } from "@/lib/workers/shared";

logWorkerStart("webhook-retry");

createWorker<WebhookRetryJob>(queueNames.webhookRetries, async (job: Job<WebhookRetryJob>) => {
  logger.warn("Webhook retry placeholder executed", {
    provider: job.data.provider,
    eventId: job.data.eventId
  });
});
