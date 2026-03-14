import { z } from "zod";

export const listConversationsQuerySchema = z.object({
  status: z.enum(["OPEN", "AI_ANSWERED", "NEEDS_HUMAN", "RESOLVED", "CLOSED"]).optional(),
  search: z.string().optional()
});

export const conversationIdSchema = z.object({
  id: z.string()
});

export const conversationMessageSchema = z.object({
  content: z.string().min(2).max(4000)
});

export const automateConversationSchema = z.object({
  conversationId: z.string(),
  customerMessage: z.string().min(4),
  channel: z.enum(["chat_widget", "email", "shopify_admin"]).default("chat_widget")
});
