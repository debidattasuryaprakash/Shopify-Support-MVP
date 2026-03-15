import { Job } from "bullmq";

import { logger } from "@/lib/logger";
import { queueNames, type AnalyticsAggregationJob } from "@/lib/queue-jobs";
import { getAnalyticsSummary } from "@/lib/services/analytics";
import { createWorker, logWorkerStart } from "@/lib/workers/shared";

logWorkerStart("analytics");

void createWorker<AnalyticsAggregationJob>(queueNames.analyticsAggregation, async (job: Job<AnalyticsAggregationJob>) => {
  logger.info("Running analytics aggregation", { organizationId: job.data.organizationId });
  await getAnalyticsSummary();
});
