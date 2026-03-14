import { ConversationStatus, MessageSenderType, OrganizationRole, Prisma } from "@prisma/client";

import { requireCurrentOrganization } from "@/lib/auth/organization";
import { addDemoConversationMessage, getDemoConversation, listDemoConversations, updateDemoConversation } from "@/lib/demo";
import { env } from "@/lib/env";
import { AppError } from "@/lib/errors";
import { prisma } from "@/lib/prisma";
import { automateConversation } from "@/lib/services/conversation-automation";

export async function listConversations(input: { status?: ConversationStatus; search?: string }) {
  if (env.DEMO_MODE) {
    return listDemoConversations().filter((conversation) => {
      const matchesStatus = input.status ? conversation.status === input.status : true;
      const haystack = [conversation.subject, conversation.customer?.email, conversation.customer?.firstName, conversation.messages[0]?.content].join(" ").toLowerCase();
      const matchesSearch = input.search ? haystack.includes(input.search.toLowerCase()) : true;
      return matchesStatus && matchesSearch;
    });
  }

  const { organization } = await requireCurrentOrganization();

  const conversations = await prisma.conversation.findMany({
    where: {
      organizationId: organization.id,
      ...(input.status ? { status: input.status } : {}),
      ...(input.search
        ? {
            OR: [
              { subject: { contains: input.search, mode: "insensitive" } },
              { customer: { email: { contains: input.search, mode: "insensitive" } } },
              { customer: { firstName: { contains: input.search, mode: "insensitive" } } },
              { messages: { some: { content: { contains: input.search, mode: "insensitive" } } } }
            ]
          }
        : {})
    },
    include: {
      customer: true,
      assignedTo: true,
      messages: {
        orderBy: {
          createdAt: "desc"
        },
        take: 1
      }
    },
    orderBy: {
      updatedAt: "desc"
    }
  });

  return conversations;
}

export async function getConversation(conversationId: string) {
  if (env.DEMO_MODE) {
    const conversation = getDemoConversation(conversationId);

    if (!conversation) {
      throw new AppError("Conversation not found.", 404, "CONVERSATION_NOT_FOUND");
    }

    return conversation;
  }

  const { organization } = await requireCurrentOrganization();

  const conversation = await prisma.conversation.findFirst({
    where: {
      id: conversationId,
      organizationId: organization.id
    },
    include: {
      customer: true,
      assignedTo: true,
      messages: {
        orderBy: {
          createdAt: "asc"
        }
      }
    }
  });

  if (!conversation) {
    throw new AppError("Conversation not found.", 404, "CONVERSATION_NOT_FOUND");
  }

  return conversation;
}

export async function addConversationMessage(conversationId: string, content: string) {
  if (env.DEMO_MODE) {
    const message = addDemoConversationMessage({
      conversationId,
      senderType: "HUMAN_AGENT",
      content,
      metadata: { authorUserId: "demo-user-owner" }
    });

    if (!message) {
      throw new AppError("Conversation not found.", 404, "CONVERSATION_NOT_FOUND");
    }

    updateDemoConversation({ conversationId, status: ConversationStatus.OPEN, assignedToUserId: "demo-user-owner", needsHuman: false });
    return message;
  }

  const { organization, session } = await requireCurrentOrganization(OrganizationRole.AGENT);

  const conversation = await prisma.conversation.findFirst({
    where: {
      id: conversationId,
      organizationId: organization.id
    }
  });

  if (!conversation) {
    throw new AppError("Conversation not found.", 404, "CONVERSATION_NOT_FOUND");
  }

  const message = await prisma.conversationMessage.create({
    data: {
      organizationId: organization.id,
      conversationId,
      senderType: MessageSenderType.HUMAN_AGENT,
      content,
      metadata: {
        authorUserId: session.userId
      } as Prisma.InputJsonValue
    }
  });

  await prisma.conversation.update({
    where: {
      id: conversationId
    },
    data: {
      status: ConversationStatus.OPEN,
      needsHuman: false,
      assignedToUserId: session.userId,
      lastMessageAt: new Date()
    }
  });

  return message;
}

export async function assignConversationToCurrentUser(conversationId: string) {
  if (env.DEMO_MODE) {
    const updated = updateDemoConversation({ conversationId, assignedToUserId: "demo-user-owner", needsHuman: true });
    if (!updated) {
      throw new AppError("Conversation not found.", 404, "CONVERSATION_NOT_FOUND");
    }
    return { count: 1 };
  }

  const { organization, session } = await requireCurrentOrganization(OrganizationRole.AGENT);

  return prisma.conversation.updateMany({
    where: {
      id: conversationId,
      organizationId: organization.id
    },
    data: {
      assignedToUserId: session.userId,
      needsHuman: true
    }
  });
}

async function updateConversationStatus(conversationId: string, status: ConversationStatus) {
  if (env.DEMO_MODE) {
    const updated = updateDemoConversation({ conversationId, status, needsHuman: status === ConversationStatus.NEEDS_HUMAN });
    if (!updated) {
      throw new AppError("Conversation not found.", 404, "CONVERSATION_NOT_FOUND");
    }
    return { updated: true };
  }

  const { organization } = await requireCurrentOrganization(OrganizationRole.AGENT);

  const result = await prisma.conversation.updateMany({
    where: {
      id: conversationId,
      organizationId: organization.id
    },
    data: {
      status,
      needsHuman: status === ConversationStatus.NEEDS_HUMAN,
      lastMessageAt: new Date()
    }
  });

  if (!result.count) {
    throw new AppError("Conversation not found.", 404, "CONVERSATION_NOT_FOUND");
  }

  return { updated: true };
}

export function resolveConversation(conversationId: string) {
  return updateConversationStatus(conversationId, ConversationStatus.RESOLVED);
}

export function closeConversation(conversationId: string) {
  return updateConversationStatus(conversationId, ConversationStatus.CLOSED);
}

export async function createWidgetConversation(params: {
  organizationId: string;
  customerId: string;
  initialMessage: string;
}) {
  if (env.DEMO_MODE) {
    addDemoConversationMessage({ conversationId: "demo-conversation-2", senderType: "CUSTOMER", content: params.initialMessage });
    addDemoConversationMessage({
      conversationId: "demo-conversation-2",
      senderType: "AI_AGENT",
      content: "Standard shipping takes 3-5 business days and expedited shipping takes 1-2 business days.",
      metadata: { confidenceScore: 0.86, reasonCode: "SAFE_TO_SEND" }
    });
    updateDemoConversation({ conversationId: "demo-conversation-2", status: ConversationStatus.AI_ANSWERED, needsHuman: false });

    return {
      conversationId: "demo-conversation-2",
      aiResponse: {
        answer: "Standard shipping takes 3-5 business days and expedited shipping takes 1-2 business days.",
        confidenceScore: 0.86,
        citedChunkIds: ["demo-chunk-1"],
        shouldEscalate: false,
        reasonCode: "SAFE_TO_SEND"
      }
    };
  }

  const conversation = await prisma.conversation.create({
    data: {
      organizationId: params.organizationId,
      customerId: params.customerId,
      channel: "CHAT_WIDGET",
      status: ConversationStatus.OPEN,
      subject: params.initialMessage.slice(0, 80),
      lastMessageAt: new Date()
    }
  });

  await prisma.conversationMessage.create({
    data: {
      organizationId: params.organizationId,
      conversationId: conversation.id,
      senderType: MessageSenderType.CUSTOMER,
      content: params.initialMessage
    }
  });

  const aiResponse = await automateConversation({
    organizationId: params.organizationId,
    conversationId: conversation.id,
    customerMessage: params.initialMessage
  });

  return {
    conversationId: conversation.id,
    aiResponse
  };
}
