import { ConversationStatus, MessageSenderType } from "@prisma/client";

import { demoState } from "@/lib/demo";
import { env } from "@/lib/env";
import { AppError } from "@/lib/errors";
import { prisma } from "@/lib/prisma";
import { getActiveSubscriptionForOrganization } from "@/lib/services/billing";
import { retrieveRelevantChunks } from "@/lib/services/retrieval";
import { generateSupportResponse } from "@/lib/services/response-generation";
import { getCurrentUsageSnapshot, recordUsage } from "@/lib/services/usage";

export async function automateConversation(input: { organizationId: string; conversationId: string; customerMessage: string }) {
  if (env.DEMO_MODE) {
    return {
      answer: "Standard shipping takes 3-5 business days and expedited shipping takes 1-2 business days.",
      confidenceScore: 0.86,
      citedChunkIds: ["demo-chunk-1"],
      shouldEscalate: false,
      reasonCode: "SAFE_TO_SEND" as const
    };
  }

  const conversation = await prisma.conversation.findFirst({
    where: {
      id: input.conversationId,
      organizationId: input.organizationId
    }
  });

  if (!conversation) {
    throw new AppError("Conversation not found.", 404, "CONVERSATION_NOT_FOUND");
  }

  const settings = await prisma.organizationSettings.findUnique({
    where: {
      organizationId: input.organizationId
    }
  });

  const subscription = await getActiveSubscriptionForOrganization(input.organizationId);
  const usage = await getCurrentUsageSnapshot(input.organizationId, subscription?.planKey);

  if (usage.overLimit) {
    const overLimitResponse = {
      answer: "AI auto-replies are paused because this workspace has reached its monthly plan limit. A human teammate should respond next.",
      confidenceScore: 0,
      citedChunkIds: [],
      shouldEscalate: true,
      reasonCode: "LOW_CONFIDENCE" as const
    };

    await prisma.$transaction(async (tx) => {
      await tx.conversation.update({
        where: { id: input.conversationId },
        data: {
          needsHuman: true,
          status: ConversationStatus.NEEDS_HUMAN,
          lastMessageAt: new Date()
        }
      });
    });

    return overLimitResponse;
  }

  const retrievedChunks = await retrieveRelevantChunks({
    organizationId: input.organizationId,
    query: input.customerMessage
  });

  const response = await generateSupportResponse({
    query: input.customerMessage,
    threshold: settings?.aiEscalationThreshold ?? 0.72,
    retrievedChunks
  });

  await prisma.$transaction(async (tx) => {
    await tx.conversationMessage.create({
      data: {
        organizationId: input.organizationId,
        conversationId: input.conversationId,
        senderType: MessageSenderType.AI_AGENT,
        content: response.answer,
        metadata: {
          citedChunkIds: response.citedChunkIds,
          confidenceScore: response.confidenceScore,
          reasonCode: response.reasonCode
        }
      }
    });

    await tx.aIResponseLog.create({
      data: {
        organizationId: input.organizationId,
        conversationId: input.conversationId,
        model: env.OPENAI_MODEL,
        confidenceScore: response.confidenceScore,
        wasEscalated: response.shouldEscalate
      }
    });

    await tx.conversation.update({
      where: {
        id: input.conversationId
      },
      data: {
        needsHuman: response.shouldEscalate,
        status: response.shouldEscalate ? ConversationStatus.NEEDS_HUMAN : ConversationStatus.AI_ANSWERED,
        lastMessageAt: new Date()
      }
    });
  });

  await recordUsage({
    organizationId: input.organizationId,
    metric: "AI_REPLY"
  });

  return response;
}
