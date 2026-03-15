import { z } from "zod";

export const sourceTypeSchema = z.enum(["faq", "text", "pdf", "txt", "url"]);

export const listSourcesQuerySchema = z.object({
  status: z.enum(["pending", "processing", "completed", "failed"]).optional()
});

export const createSourceSchema = z.object({
  title: z.string().min(2),
  type: sourceTypeSchema,
  sourceUrl: z.string().url().optional(),
  rawContent: z.string().min(1).optional(),
  fileName: z.string().min(1).optional(),
  mimeType: z.string().min(1).optional(),
  uploadBytes: z.instanceof(Uint8Array).optional()
});

export const sourceIdSchema = z.object({
  id: z.string().cuid()
});

export const supportAIResponseSchema = z.object({
  answer: z.string(),
  confidenceScore: z.number().min(0).max(1),
  citedChunkIds: z.array(z.string().cuid()),
  shouldEscalate: z.boolean(),
  reasonCode: z.enum([
    "INSUFFICIENT_CONTEXT",
    "LOW_CONFIDENCE",
    "ORDER_LOOKUP_REQUIRED",
    "POLICY_UNVERIFIED",
    "SAFE_TO_SEND"
  ])
});

export type SupportAIResponse = z.infer<typeof supportAIResponseSchema>;
