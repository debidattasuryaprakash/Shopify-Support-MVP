import { z } from "zod";

export const widgetSessionSchema = z.object({
  organizationSlug: z.string().min(2),
  visitorEmail: z.string().email().optional(),
  visitorName: z.string().min(2).optional()
});

export const widgetMessageSchema = z.object({
  token: z.string().min(10),
  conversationId: z.string(),
  message: z.string().min(2).max(4000)
});

export const widgetConversationQuerySchema = z.object({
  token: z.string().min(10)
});
