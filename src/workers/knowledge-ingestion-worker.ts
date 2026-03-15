import { Job } from "bullmq";

import { queueNames, type KnowledgeIngestionJob } from "@/lib/queue-jobs";
import { processKnowledgeSource } from "@/lib/services/knowledge-ingestion";
import { createWorker, logWorkerStart } from "@/lib/workers/shared";

logWorkerStart("knowledge-ingestion");

void createWorker<KnowledgeIngestionJob>(queueNames.knowledgeIngestion, async (job: Job<KnowledgeIngestionJob>) => {
  await processKnowledgeSource(job.data);
});
