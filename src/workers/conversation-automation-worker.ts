import { Job } from "bullmq";

import { queueNames, type ConversationAutomationJob } from "@/lib/queue-jobs";
import { automateConversation } from "@/lib/services/conversation-automation";
import { createWorker, logWorkerStart } from "@/lib/workers/shared";

logWorkerStart("conversation-automation");

void createWorker<ConversationAutomationJob>(queueNames.conversationAutomation, async (job: Job<ConversationAutomationJob>) => {
  await automateConversation(job.data);
});
