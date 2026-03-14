import { KnowledgeSourceType, ProcessingStatus } from "@prisma/client";

type SourceTypeInput = "faq" | "text" | "pdf" | "txt" | "url";
type ProcessingStatusInput = "pending" | "processing" | "completed" | "failed";

const sourceTypeMap: Record<SourceTypeInput, KnowledgeSourceType> = {
  faq: KnowledgeSourceType.FAQ,
  text: KnowledgeSourceType.TEXT,
  pdf: KnowledgeSourceType.PDF,
  txt: KnowledgeSourceType.TXT,
  url: KnowledgeSourceType.URL
};

const processingStatusMap: Record<ProcessingStatusInput, ProcessingStatus> = {
  pending: ProcessingStatus.PENDING,
  processing: ProcessingStatus.PROCESSING,
  completed: ProcessingStatus.COMPLETED,
  failed: ProcessingStatus.FAILED
};

export function toKnowledgeSourceType(type: SourceTypeInput) {
  return sourceTypeMap[type];
}

export function toProcessingStatus(status: ProcessingStatusInput) {
  return processingStatusMap[status];
}
