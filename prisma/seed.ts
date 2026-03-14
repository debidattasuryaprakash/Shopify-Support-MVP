import {
  PrismaClient,
  OrganizationRole,
  ProcessingStatus,
  SubscriptionStatus,
  KnowledgeSourceType,
  ChannelType,
  ConversationStatus,
  MessageSenderType,
  UsageMetric
} from "@prisma/client";

import { hashPassword } from "../src/lib/crypto";

const prisma = new PrismaClient();

async function main() {
  const organization = await prisma.organization.upsert({
    where: { slug: "pilot-thread-co" },
    update: {},
    create: {
      name: "Pilot Thread Co",
      slug: "pilot-thread-co"
    }
  });

  const user = await prisma.user.upsert({
    where: { email: "founder@pilotthread.co" },
    update: {},
    create: {
      email: "founder@pilotthread.co",
      name: "Avery Chen",
      passwordHash: hashPassword("DemoPass123!")
    }
  });

  const agent = await prisma.user.upsert({
    where: { email: "agent@pilotthread.co" },
    update: {},
    create: {
      email: "agent@pilotthread.co",
      name: "Mina Patel",
      passwordHash: hashPassword("DemoPass123!")
    }
  });

  const secondAgent = await prisma.user.upsert({
    where: { email: "ops@pilotthread.co" },
    update: {},
    create: {
      email: "ops@pilotthread.co",
      name: "Rhea Thompson",
      passwordHash: hashPassword("DemoPass123!")
    }
  });

  await prisma.organizationMembership.upsert({
    where: {
      organizationId_userId: {
        organizationId: organization.id,
        userId: user.id
      }
    },
    update: {
      role: OrganizationRole.OWNER
    },
    create: {
      organizationId: organization.id,
      userId: user.id,
      role: OrganizationRole.OWNER
    }
  });

  await prisma.organizationMembership.upsert({
    where: {
      organizationId_userId: {
        organizationId: organization.id,
        userId: secondAgent.id
      }
    },
    update: {
      role: OrganizationRole.AGENT
    },
    create: {
      organizationId: organization.id,
      userId: secondAgent.id,
      role: OrganizationRole.AGENT
    }
  });

  await prisma.organizationMembership.upsert({
    where: {
      organizationId_userId: {
        organizationId: organization.id,
        userId: agent.id
      }
    },
    update: {
      role: OrganizationRole.AGENT
    },
    create: {
      organizationId: organization.id,
      userId: agent.id,
      role: OrganizationRole.AGENT
    }
  });

  await prisma.organizationSettings.upsert({
    where: { organizationId: organization.id },
    update: {},
    create: {
      organizationId: organization.id,
      supportBrandName: "Pilot Thread Support",
      supportEmail: "support@pilotthread.co",
      defaultHandoffMessage: "We are looping in a human teammate and will follow up shortly.",
      widgetPrimaryColor: "#1D4ED8",
      widgetWelcomeText: "Hi there. Ask us about shipping, returns, sizing, or order help.",
      aiEscalationThreshold: 0.72
    }
  });

  const existingSubscription = await prisma.subscription.findFirst({
    where: {
      organizationId: organization.id,
      planKey: "growth"
    }
  });

  if (!existingSubscription) {
    await prisma.subscription.create({
      data: {
        organizationId: organization.id,
        planKey: "growth",
        status: SubscriptionStatus.TRIALING,
        seats: 5
      }
    });
  }

  await prisma.shopifyConnection.upsert({
    where: { shopDomain: "pilot-thread-co.myshopify.com" },
    update: {},
    create: {
      organizationId: organization.id,
      shopDomain: "pilot-thread-co.myshopify.com",
      scopes: ["read_products", "read_customers", "read_orders"],
      status: ProcessingStatus.COMPLETED,
      provider: "mock",
      metadata: {
        mode: "seed"
      }
    }
  });

  let source = await prisma.knowledgeBaseSource.findFirst({
    where: {
      organizationId: organization.id,
      title: "Shipping FAQ"
    }
  });

  if (!source) {
    source = await prisma.knowledgeBaseSource.create({
      data: {
        organizationId: organization.id,
        title: "Shipping FAQ",
        type: KnowledgeSourceType.FAQ,
        rawContent:
          "Standard shipping takes 3-5 business days. Expedited shipping takes 1-2 business days. Orders cannot be edited after they leave the warehouse.",
        processingStatus: ProcessingStatus.COMPLETED,
        lastProcessedAt: new Date()
      }
    });
  }

  const existingChunk = await prisma.knowledgeChunk.findFirst({
    where: {
      organizationId: organization.id,
      sourceId: source.id
    }
  });

  if (!existingChunk) {
    await prisma.knowledgeChunk.create({
      data: {
        organizationId: organization.id,
        sourceId: source.id,
        content: "Standard shipping takes 3-5 business days. Expedited shipping takes 1-2 business days.",
        tokenCount: 20,
        embeddingModel: "seed",
        embedding: [0.1, 0.2, 0.3],
        metadata: {
          chunkIndex: 0
        }
      }
    });
  }

  await prisma.earlyAccessLead.upsert({
    where: {
      email_storeUrl: {
        email: "ops@northstargoods.com",
        storeUrl: "https://northstargoods.com"
      }
    },
    update: {},
    create: {
      name: "Jordan Rivera",
      email: "ops@northstargoods.com",
      storeUrl: "https://northstargoods.com",
      estimatedMonthlyVolume: 1200,
      biggestSupportIssue: "Order tracking requests are flooding the inbox after every product drop."
    }
  });

  await prisma.earlyAccessLead.upsert({
    where: {
      email_storeUrl: {
        email: "cx@harborandash.com",
        storeUrl: "https://harborandash.com"
      }
    },
    update: {},
    create: {
      name: "Sofia Bennett",
      email: "cx@harborandash.com",
      storeUrl: "https://harborandash.com",
      estimatedMonthlyVolume: 800,
      biggestSupportIssue: "Customers keep asking sizing and return-policy questions before checkout."
    }
  });

  const customer = await prisma.customer.upsert({
    where: {
      organizationId_externalId: {
        organizationId: organization.id,
        externalId: "shopify_1001"
      }
    },
    update: {},
    create: {
      organizationId: organization.id,
      externalId: "shopify_1001",
      email: "customer@pilotthread.co",
      firstName: "Jamie",
      lastName: "Lopez",
      totalOrders: 4,
      totalSpendAmount: 312.4,
      currencyCode: "USD"
    }
  });

  const widgetCustomer = await prisma.customer.upsert({
    where: {
      organizationId_externalId: {
        organizationId: organization.id,
        externalId: "visitor_demo_001"
      }
    },
    update: {},
    create: {
      organizationId: organization.id,
      externalId: "visitor_demo_001",
      firstName: "Website",
      lastName: "Visitor"
    }
  });

  const vipCustomer = await prisma.customer.upsert({
    where: {
      organizationId_externalId: {
        organizationId: organization.id,
        externalId: "shopify_1002"
      }
    },
    update: {},
    create: {
      organizationId: organization.id,
      externalId: "shopify_1002",
      email: "vip@pilotthread.co",
      firstName: "Morgan",
      lastName: "Reed",
      totalOrders: 12,
      totalSpendAmount: 1042.5,
      currencyCode: "USD"
    }
  });

  const openConversation = await prisma.conversation.upsert({
    where: { id: "cm-open-conversation-demo" },
    update: {
      organizationId: organization.id,
      customerId: customer.id,
      assignedToUserId: agent.id,
      channel: ChannelType.EMAIL,
      status: ConversationStatus.NEEDS_HUMAN,
      subject: "Need to change shipping address",
      lastMessageAt: new Date(),
      needsHuman: true
    },
    create: {
      id: "cm-open-conversation-demo",
      organizationId: organization.id,
      customerId: customer.id,
      assignedToUserId: agent.id,
      channel: ChannelType.EMAIL,
      status: ConversationStatus.NEEDS_HUMAN,
      subject: "Need to change shipping address",
      lastMessageAt: new Date(),
      needsHuman: true
    }
  });

  const aiConversation = await prisma.conversation.upsert({
    where: { id: "cm-ai-conversation-demo" },
    update: {
      organizationId: organization.id,
      customerId: widgetCustomer.id,
      channel: ChannelType.CHAT_WIDGET,
      status: ConversationStatus.AI_ANSWERED,
      subject: "How long does shipping take?",
      lastMessageAt: new Date(),
      needsHuman: false
    },
    create: {
      id: "cm-ai-conversation-demo",
      organizationId: organization.id,
      customerId: widgetCustomer.id,
      channel: ChannelType.CHAT_WIDGET,
      status: ConversationStatus.AI_ANSWERED,
      subject: "How long does shipping take?",
      lastMessageAt: new Date(),
      needsHuman: false
    }
  });

  const resolvedConversation = await prisma.conversation.upsert({
    where: { id: "cm-resolved-conversation-demo" },
    update: {
      organizationId: organization.id,
      customerId: vipCustomer.id,
      assignedToUserId: secondAgent.id,
      channel: ChannelType.SHOPIFY_ADMIN,
      status: ConversationStatus.RESOLVED,
      subject: "Return policy confirmation",
      lastMessageAt: new Date(),
      needsHuman: false
    },
    create: {
      id: "cm-resolved-conversation-demo",
      organizationId: organization.id,
      customerId: vipCustomer.id,
      assignedToUserId: secondAgent.id,
      channel: ChannelType.SHOPIFY_ADMIN,
      status: ConversationStatus.RESOLVED,
      subject: "Return policy confirmation",
      lastMessageAt: new Date(),
      needsHuman: false
    }
  });

  await prisma.conversationMessage.deleteMany({
    where: {
      conversationId: {
        in: [openConversation.id, aiConversation.id, resolvedConversation.id]
      }
    }
  });

  await prisma.conversationMessage.createMany({
    data: [
      {
        organizationId: organization.id,
        conversationId: openConversation.id,
        senderType: MessageSenderType.CUSTOMER,
        content: "My order is already out for delivery. Can I still change the shipping address?"
      },
      {
        organizationId: organization.id,
        conversationId: openConversation.id,
        senderType: MessageSenderType.AI_AGENT,
        content: "I can confirm the order is already in transit, so I’m routing this to a teammate to confirm address-change options.",
        metadata: {
          confidenceScore: 0.42,
          reasonCode: "ORDER_LOOKUP_REQUIRED"
        }
      },
      {
        organizationId: organization.id,
        conversationId: aiConversation.id,
        senderType: MessageSenderType.CUSTOMER,
        content: "How long does shipping take?"
      },
      {
        organizationId: organization.id,
        conversationId: aiConversation.id,
        senderType: MessageSenderType.AI_AGENT,
        content: "Standard shipping takes 3-5 business days and expedited shipping takes 1-2 business days.",
        metadata: {
          confidenceScore: 0.86,
          reasonCode: "SAFE_TO_SEND"
        }
      },
      {
        organizationId: organization.id,
        conversationId: resolvedConversation.id,
        senderType: MessageSenderType.CUSTOMER,
        content: "Can you confirm whether sale items are still eligible for returns?"
      },
      {
        organizationId: organization.id,
        conversationId: resolvedConversation.id,
        senderType: MessageSenderType.HUMAN_AGENT,
        content: "Yes. Sale items can be returned within 14 days if they are unworn and have original tags attached."
      }
    ]
  });

  await prisma.aIResponseLog.deleteMany({
    where: {
      conversationId: {
        in: [openConversation.id, aiConversation.id, resolvedConversation.id]
      }
    }
  });

  await prisma.aIResponseLog.createMany({
    data: [
      {
        organizationId: organization.id,
        conversationId: openConversation.id,
        model: "heuristic-fallback",
        confidenceScore: 0.42,
        wasEscalated: true
      },
      {
        organizationId: organization.id,
        conversationId: aiConversation.id,
        model: "heuristic-fallback",
        confidenceScore: 0.86,
        wasEscalated: false
      },
      {
        organizationId: organization.id,
        conversationId: resolvedConversation.id,
        model: "heuristic-fallback",
        confidenceScore: 0.64,
        wasEscalated: false
      }
    ]
  });

  await prisma.usageRecord.deleteMany({
    where: {
      organizationId: organization.id
    }
  });

  await prisma.usageRecord.createMany({
    data: [
      {
        organizationId: organization.id,
        metric: UsageMetric.AI_REPLY,
        quantity: 128,
        periodStart: new Date(new Date().getFullYear(), new Date().getMonth(), 1),
        periodEnd: new Date()
      },
      {
        organizationId: organization.id,
        metric: UsageMetric.HUMAN_HANDOFF,
        quantity: 34,
        periodStart: new Date(new Date().getFullYear(), new Date().getMonth(), 1),
        periodEnd: new Date()
      },
      {
        organizationId: organization.id,
        metric: UsageMetric.RESOLUTION,
        quantity: 92,
        periodStart: new Date(new Date().getFullYear(), new Date().getMonth(), 1),
        periodEnd: new Date()
      },
      {
        organizationId: organization.id,
        metric: UsageMetric.KNOWLEDGE_INGESTION,
        quantity: 6,
        periodStart: new Date(new Date().getFullYear(), new Date().getMonth(), 1),
        periodEnd: new Date()
      }
    ]
  });

  const returnPolicySource = await prisma.knowledgeBaseSource.findFirst({
    where: {
      organizationId: organization.id,
      title: "Returns Policy"
    }
  });

  if (!returnPolicySource) {
    const createdSource = await prisma.knowledgeBaseSource.create({
      data: {
        organizationId: organization.id,
        title: "Returns Policy",
        type: KnowledgeSourceType.TEXT,
        rawContent: "Sale items can be returned within 14 days if they are unworn and have original tags attached.",
        processingStatus: ProcessingStatus.COMPLETED,
        lastProcessedAt: new Date()
      }
    });

    await prisma.knowledgeChunk.create({
      data: {
        organizationId: organization.id,
        sourceId: createdSource.id,
        content: "Sale items can be returned within 14 days if they are unworn and have original tags attached.",
        tokenCount: 18,
        embeddingModel: "seed",
        embedding: [0.22, 0.18, 0.41],
        metadata: {
          chunkIndex: 0
        }
      }
    });
  }
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
