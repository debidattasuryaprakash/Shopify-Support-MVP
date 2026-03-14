import { ChannelType, ConversationStatus, KnowledgeSourceType, OrganizationRole, ProcessingStatus, SubscriptionStatus } from "@prisma/client";

type DemoMessage = {
  id: string;
  senderType: "CUSTOMER" | "AI_AGENT" | "HUMAN_AGENT" | "SYSTEM";
  content: string;
  createdAt: Date;
  metadata?: Record<string, unknown> | null;
};

type DemoConversation = {
  id: string;
  organizationId: string;
  customerId: string;
  assignedToUserId?: string | null;
  channel: ChannelType;
  status: ConversationStatus;
  subject: string;
  lastMessageAt: Date;
  updatedAt: Date;
  needsHuman: boolean;
  messages: DemoMessage[];
};

const organization = {
  id: "demo-org-1",
  name: "Pilot Thread Co",
  slug: "pilot-thread-co",
  stripeCustomerId: "cus_demo_123",
  createdAt: new Date(),
  updatedAt: new Date()
};

const users = [
  { id: "demo-user-owner", email: "founder@pilotthread.co", name: "Avery Chen", role: OrganizationRole.OWNER },
  { id: "demo-user-agent", email: "agent@pilotthread.co", name: "Mina Patel", role: OrganizationRole.AGENT },
  { id: "demo-user-agent-2", email: "ops@pilotthread.co", name: "Rhea Thompson", role: OrganizationRole.AGENT }
] as const;

const customers = [
  { id: "demo-customer-1", organizationId: organization.id, email: "customer@pilotthread.co", firstName: "Jamie", lastName: "Lopez" },
  { id: "demo-customer-2", organizationId: organization.id, email: "visitor@pilotthread.co", firstName: "Website", lastName: "Visitor" },
  { id: "demo-customer-3", organizationId: organization.id, email: "vip@pilotthread.co", firstName: "Morgan", lastName: "Reed" }
];

const now = new Date();

const conversations: DemoConversation[] = [
  {
    id: "demo-conversation-1",
    organizationId: organization.id,
    customerId: customers[0].id,
    assignedToUserId: users[1].id,
    channel: ChannelType.EMAIL,
    status: ConversationStatus.NEEDS_HUMAN,
    subject: "Need to change shipping address",
    lastMessageAt: now,
    updatedAt: now,
    needsHuman: true,
    messages: [
      {
        id: "demo-message-1",
        senderType: "CUSTOMER",
        content: "My order is already in transit. Can I still change the delivery address?",
        createdAt: new Date(Date.now() - 1000 * 60 * 25)
      },
      {
        id: "demo-message-2",
        senderType: "AI_AGENT",
        content: "Your order is already in transit, so I’m routing this to a human teammate to confirm address-change options.",
        createdAt: new Date(Date.now() - 1000 * 60 * 24),
        metadata: { confidenceScore: 0.42, reasonCode: "ORDER_LOOKUP_REQUIRED" }
      }
    ]
  },
  {
    id: "demo-conversation-2",
    organizationId: organization.id,
    customerId: customers[1].id,
    channel: ChannelType.CHAT_WIDGET,
    status: ConversationStatus.AI_ANSWERED,
    subject: "How long does shipping take?",
    lastMessageAt: new Date(Date.now() - 1000 * 60 * 90),
    updatedAt: new Date(Date.now() - 1000 * 60 * 90),
    needsHuman: false,
    messages: [
      {
        id: "demo-message-3",
        senderType: "CUSTOMER",
        content: "How long does shipping take?",
        createdAt: new Date(Date.now() - 1000 * 60 * 92)
      },
      {
        id: "demo-message-4",
        senderType: "AI_AGENT",
        content: "Standard shipping takes 3-5 business days and expedited shipping takes 1-2 business days.",
        createdAt: new Date(Date.now() - 1000 * 60 * 90),
        metadata: { confidenceScore: 0.86, reasonCode: "SAFE_TO_SEND" }
      }
    ]
  },
  {
    id: "demo-conversation-3",
    organizationId: organization.id,
    customerId: customers[2].id,
    assignedToUserId: users[2].id,
    channel: ChannelType.SHOPIFY_ADMIN,
    status: ConversationStatus.RESOLVED,
    subject: "Return policy confirmation",
    lastMessageAt: new Date(Date.now() - 1000 * 60 * 300),
    updatedAt: new Date(Date.now() - 1000 * 60 * 300),
    needsHuman: false,
    messages: [
      {
        id: "demo-message-5",
        senderType: "CUSTOMER",
        content: "Can you confirm whether sale items are still eligible for returns?",
        createdAt: new Date(Date.now() - 1000 * 60 * 310)
      },
      {
        id: "demo-message-6",
        senderType: "HUMAN_AGENT",
        content: "Yes. Sale items can be returned within 14 days if they are unworn and have original tags attached.",
        createdAt: new Date(Date.now() - 1000 * 60 * 300)
      }
    ]
  }
];

const kbSources = [
  {
    id: "demo-source-1",
    organizationId: organization.id,
    title: "Shipping FAQ",
    type: KnowledgeSourceType.FAQ,
    processingStatus: ProcessingStatus.COMPLETED,
    rawContent: "Standard shipping takes 3-5 business days. Expedited shipping takes 1-2 business days.",
    updatedAt: now,
    createdAt: now,
    lastProcessedAt: now,
    errorMessage: null,
    chunks: [
      {
        id: "demo-chunk-1",
        content: "Standard shipping takes 3-5 business days. Expedited shipping takes 1-2 business days.",
        createdAt: now
      }
    ]
  },
  {
    id: "demo-source-2",
    organizationId: organization.id,
    title: "Returns Policy",
    type: KnowledgeSourceType.TEXT,
    processingStatus: ProcessingStatus.COMPLETED,
    rawContent: "Sale items can be returned within 14 days if they are unworn and have original tags attached.",
    updatedAt: now,
    createdAt: now,
    lastProcessedAt: now,
    errorMessage: null,
    chunks: [
      {
        id: "demo-chunk-2",
        content: "Sale items can be returned within 14 days if they are unworn and have original tags attached.",
        createdAt: now
      }
    ]
  }
];

const shopifyConnections = [
  {
    id: "demo-shopify-1",
    organizationId: organization.id,
    shopDomain: "pilot-thread-co.myshopify.com",
    provider: "mock",
    status: ProcessingStatus.COMPLETED,
    scopes: ["read_products", "read_customers", "read_orders"],
    createdAt: now,
    updatedAt: now
  }
];

const settings = {
  id: "demo-settings-1",
  organizationId: organization.id,
  supportEmail: "support@pilotthread.co",
  supportBrandName: "Pilot Thread Support",
  defaultHandoffMessage: "We are looping in a human teammate and will follow up shortly.",
  widgetPrimaryColor: "#1D4ED8",
  widgetWelcomeText: "Hi there. Ask us about shipping, returns, sizing, or order help.",
  aiEscalationThreshold: 0.72,
  createdAt: now,
  updatedAt: now
};

const subscription: {
  id: string;
  organizationId: string;
  provider: string;
  planKey: string;
  seats: number;
  stripeCustomerId: string;
  status: SubscriptionStatus;
  createdAt: Date;
  updatedAt: Date;
} = {
  id: "demo-subscription-1",
  organizationId: organization.id,
  provider: "stripe",
  planKey: "growth",
  seats: 5,
  stripeCustomerId: "cus_demo_123",
  status: SubscriptionStatus.TRIALING,
  createdAt: now,
  updatedAt: now
};

export const demoState = {
  organization,
  users,
  customers,
  conversations,
  kbSources,
  shopifyConnections,
  settings,
  subscription
};

export function getDemoUserByEmail(email: string) {
  return users.find((user) => user.email === email.toLowerCase()) ?? null;
}

export function getDemoSessionUser(userId: string) {
  const user = users.find((item) => item.id === userId) ?? users[0];

  return {
    id: user.id,
    email: user.email,
    name: user.name,
    memberships: [
      {
        id: `membership-${user.id}`,
        organizationId: organization.id,
        userId: user.id,
        role: user.role,
        organization
      }
    ]
  };
}

export function listDemoConversations() {
  return conversations.map((conversation) => {
    const customer = customers.find((item) => item.id === conversation.customerId) ?? null;
    const assignedTo = users.find((user) => user.id === conversation.assignedToUserId) ?? null;

    return {
      ...conversation,
      customer,
      assignedTo,
      messages: [...conversation.messages].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime()).slice(0, 1)
    };
  });
}

export function getDemoConversation(id: string) {
  const conversation = conversations.find((item) => item.id === id);
  if (!conversation) {
    return null;
  }

  return {
    ...conversation,
    customer: customers.find((item) => item.id === conversation.customerId) ?? null,
    assignedTo: users.find((user) => user.id === conversation.assignedToUserId) ?? null,
    messages: [...conversation.messages].sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime())
  };
}

export function addDemoConversationMessage(input: { conversationId: string; senderType: DemoMessage["senderType"]; content: string; metadata?: Record<string, unknown> }) {
  const conversation = conversations.find((item) => item.id === input.conversationId);
  if (!conversation) {
    return null;
  }

  const message = {
    id: `demo-message-${Date.now()}`,
    senderType: input.senderType,
    content: input.content,
    createdAt: new Date(),
    metadata: input.metadata ?? null
  };

  conversation.messages.push(message);
  conversation.lastMessageAt = new Date();
  conversation.updatedAt = new Date();

  return message;
}

export function updateDemoConversation(input: { conversationId: string; status?: ConversationStatus; assignedToUserId?: string | null; needsHuman?: boolean }) {
  const conversation = conversations.find((item) => item.id === input.conversationId);
  if (!conversation) {
    return null;
  }

  if (input.status) {
    conversation.status = input.status;
  }

  if (typeof input.assignedToUserId !== "undefined") {
    conversation.assignedToUserId = input.assignedToUserId;
  }

  if (typeof input.needsHuman !== "undefined") {
    conversation.needsHuman = input.needsHuman;
  }

  conversation.updatedAt = new Date();
  return conversation;
}
