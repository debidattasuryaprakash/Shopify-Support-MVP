import { randomUUID } from "node:crypto";
import { Prisma } from "@prisma/client";

import { addDemoConversationMessage, demoState, getDemoConversation, updateDemoConversation } from "@/lib/demo";
import { env } from "@/lib/env";
import { AppError } from "@/lib/errors";
import { hashToken, createSessionToken } from "@/lib/crypto";
import { prisma } from "@/lib/prisma";
import { automateConversation } from "@/lib/services/conversation-automation";

const WIDGET_SESSION_DURATION_MS = 1000 * 60 * 60 * 24 * 30;

export async function createWidgetSession(input: { organizationSlug: string; visitorEmail?: string; visitorName?: string }) {
  if (env.DEMO_MODE) {
    return {
      token: "demo-widget-token",
      conversationId: "demo-conversation-2",
      organizationId: demoState.organization.id,
      themeColor: demoState.settings.widgetPrimaryColor ?? "#1D4ED8",
      welcomeText: demoState.settings.widgetWelcomeText ?? "Hi there. How can we help?"
    };
  }

  const organization = await prisma.organization.findUnique({
    where: {
      slug: input.organizationSlug
    },
    include: {
      settings: true
    }
  });

  if (!organization) {
    throw new AppError("Organization not found.", 404, "ORG_NOT_FOUND");
  }

  const customer = await prisma.customer.create({
    data: {
      organizationId: organization.id,
      externalId: `visitor_${randomUUID()}`,
      email: input.visitorEmail,
      firstName: input.visitorName
    }
  });

  const token = createSessionToken();
  const expiresAt = new Date(Date.now() + WIDGET_SESSION_DURATION_MS);
  const initialConversation = await prisma.conversation.create({
    data: {
      organizationId: organization.id,
      customerId: customer.id,
      channel: "CHAT_WIDGET",
      status: "OPEN",
      subject: "Website chat",
      lastMessageAt: new Date()
    }
  });

  await prisma.widgetSession.create({
    data: {
      organizationId: organization.id,
      customerId: customer.id,
      conversationId: initialConversation.id,
      tokenHash: hashToken(token),
      expiresAt,
      metadata: {
        themeColor: organization.settings?.widgetPrimaryColor,
        welcomeText: organization.settings?.widgetWelcomeText
      } as Prisma.InputJsonValue
    }
  });

  return {
    token,
    conversationId: initialConversation.id,
    organizationId: organization.id,
    themeColor: organization.settings?.widgetPrimaryColor ?? "#1D4ED8",
    welcomeText: organization.settings?.widgetWelcomeText ?? "Hi there. How can we help?"
  };
}

async function requireWidgetSession(token: string) {
  if (env.DEMO_MODE) {
    if (token !== "demo-widget-token") {
      throw new AppError("Widget session is invalid or expired.", 401, "WIDGET_SESSION_INVALID");
    }

    return {
      id: "demo-widget-session",
      organizationId: demoState.organization.id,
      customerId: "demo-customer-2",
      conversationId: "demo-conversation-2",
      tokenHash: "demo",
      expiresAt: new Date(Date.now() + WIDGET_SESSION_DURATION_MS)
    };
  }

  const session = await prisma.widgetSession.findUnique({
    where: {
      tokenHash: hashToken(token)
    }
  });

  if (!session || session.expiresAt < new Date()) {
    throw new AppError("Widget session is invalid or expired.", 401, "WIDGET_SESSION_INVALID");
  }

  return session;
}

export async function sendWidgetMessage(input: { token: string; conversationId: string; message: string }) {
  const session = await requireWidgetSession(input.token);

  if (env.DEMO_MODE) {
    addDemoConversationMessage({ conversationId: input.conversationId, senderType: "CUSTOMER", content: input.message });
    addDemoConversationMessage({
      conversationId: input.conversationId,
      senderType: "AI_AGENT",
      content: "Standard shipping takes 3-5 business days and expedited shipping takes 1-2 business days.",
      metadata: { confidenceScore: 0.86, reasonCode: "SAFE_TO_SEND" }
    });
    updateDemoConversation({ conversationId: input.conversationId, status: "AI_ANSWERED", needsHuman: false });

    return {
      conversation: await getWidgetConversation(input.conversationId, input.token),
      aiResponse: {
        answer: "Standard shipping takes 3-5 business days and expedited shipping takes 1-2 business days.",
        confidenceScore: 0.86,
        citedChunkIds: ["demo-chunk-1"],
        shouldEscalate: false,
        reasonCode: "SAFE_TO_SEND"
      }
    };
  }

  if (session.conversationId !== input.conversationId || !session.customerId) {
    throw new AppError("Conversation access denied.", 403, "WIDGET_CONVERSATION_DENIED");
  }

  await prisma.conversationMessage.create({
    data: {
      organizationId: session.organizationId,
      conversationId: input.conversationId,
      senderType: "CUSTOMER",
      content: input.message
    }
  });

  await prisma.conversation.update({
    where: {
      id: input.conversationId
    },
    data: {
      subject: input.message.slice(0, 80),
      status: "OPEN",
      lastMessageAt: new Date()
    }
  });

  const aiResponse = await automateConversation({
    organizationId: session.organizationId,
    conversationId: input.conversationId,
    customerMessage: input.message
  });

  return {
    conversation: await getWidgetConversation(input.conversationId, input.token),
    aiResponse
  };
}

export async function getWidgetConversation(conversationId: string, token: string) {
  const session = await requireWidgetSession(token);

  if (env.DEMO_MODE) {
    const conversation = getDemoConversation(conversationId);

    if (!conversation) {
      throw new AppError("Conversation not found.", 404, "CONVERSATION_NOT_FOUND");
    }

    return conversation;
  }

  const resolvedConversationId = session.conversationId === conversationId ? conversationId : session.conversationId;

  const conversation = await prisma.conversation.findFirst({
    where: {
      id: resolvedConversationId ?? conversationId,
      organizationId: session.organizationId
    },
    include: {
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
