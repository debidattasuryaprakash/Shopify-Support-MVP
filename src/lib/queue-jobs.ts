export const queueNames = {
  knowledgeIngestion: "knowledge-ingestion",
  conversationAutomation: "conversation-automation",
  analyticsAggregation: "analytics-aggregation",
  webhookRetries: "webhook-retries"
} as const;

export type QueueName = (typeof queueNames)[keyof typeof queueNames];

export type KnowledgeIngestionJob = {
  organizationId: string;
  sourceId: string;
};

export type ConversationAutomationJob = {
  organizationId: string;
  conversationId: string;
  customerMessage: string;
};

export type AnalyticsAggregationJob = {
  organizationId: string;
};

export type WebhookRetryJob = {
  provider: "stripe";
  eventId: string;
  payload: Record<string, unknown>;
};
