import { ConversationStatus, UsageMetric } from "@prisma/client";

import { requireCurrentOrganization } from "@/lib/auth/organization";
import { demoState } from "@/lib/demo";
import { env } from "@/lib/env";
import { prisma } from "@/lib/prisma";
import { getActiveSubscriptionForOrganization, getPlanSummary } from "@/lib/services/billing";
import { getCurrentUsageSnapshot } from "@/lib/services/usage";

const keywordBuckets = ["shipping", "order", "return", "refund", "address", "size"];

export async function getAnalyticsSummary() {
  if (env.DEMO_MODE) {
    const plan = getPlanSummary(demoState.subscription.planKey);
    return {
      totalConversations: demoState.conversations.length,
      aiResolvedCount: demoState.conversations.filter((item) => item.status === ConversationStatus.AI_ANSWERED).length,
      needsHumanCount: demoState.conversations.filter((item) => item.status === ConversationStatus.NEEDS_HUMAN).length,
      averageResponseTime: 920,
      usageThisMonth: 254,
      planKey: demoState.subscription.planKey,
      planLimit: plan.aiConversations,
      usageWarning: 254 / plan.aiConversations >= 0.8,
      overLimit: 254 >= plan.aiConversations
    };
  }

  const { organization } = await requireCurrentOrganization();
  const subscription = await getActiveSubscriptionForOrganization(organization.id);
  const usageSnapshot = await getCurrentUsageSnapshot(organization.id, subscription?.planKey);
  const startOfMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1);

  const [totalConversations, aiResolvedCount, needsHumanCount, usage, aiLogs] = await Promise.all([
    prisma.conversation.count({ where: { organizationId: organization.id } }),
    prisma.conversation.count({ where: { organizationId: organization.id, status: ConversationStatus.AI_ANSWERED } }),
    prisma.conversation.count({ where: { organizationId: organization.id, status: ConversationStatus.NEEDS_HUMAN } }),
    prisma.usageRecord.findMany({ where: { organizationId: organization.id, periodStart: { gte: startOfMonth } } }),
    prisma.aIResponseLog.findMany({ where: { organizationId: organization.id } })
  ]);

  const averageResponseTime = aiLogs.length ? Math.round(aiLogs.reduce((sum, item) => sum + (item.latencyMs ?? 950), 0) / aiLogs.length) : 950;
  const usedThisMonth = usage.reduce((sum, record) => sum + record.quantity, 0);

  return {
    totalConversations,
    aiResolvedCount,
    needsHumanCount,
    averageResponseTime,
    usageThisMonth: usedThisMonth,
    planKey: subscription?.planKey ?? "starter",
    planLimit: usageSnapshot.limit,
    usageWarning: usageSnapshot.warning,
    overLimit: usageSnapshot.overLimit
  };
}

export async function getAnalyticsIssues() {
  if (env.DEMO_MODE) {
    return [
      { topic: "shipping", count: 18 },
      { topic: "order", count: 13 },
      { topic: "return", count: 7 },
      { topic: "address", count: 5 },
      { topic: "size", count: 4 },
      { topic: "refund", count: 3 }
    ];
  }

  const { organization } = await requireCurrentOrganization();
  const messages = await prisma.conversationMessage.findMany({
    where: {
      organizationId: organization.id,
      senderType: "CUSTOMER"
    },
    orderBy: {
      createdAt: "desc"
    },
    take: 100
  });

  return keywordBuckets
    .map((bucket) => ({
      topic: bucket,
      count: messages.filter((message) => message.content.toLowerCase().includes(bucket)).length
    }))
    .sort((a, b) => b.count - a.count);
}

export async function getAnalyticsTrends() {
  if (env.DEMO_MODE) {
    return [
      { label: "Mar 8", conversations: 12 },
      { label: "Mar 9", conversations: 16 },
      { label: "Mar 10", conversations: 14 },
      { label: "Mar 11", conversations: 19 },
      { label: "Mar 12", conversations: 17 },
      { label: "Mar 13", conversations: 21 },
      { label: "Mar 14", conversations: 15 }
    ];
  }

  const { organization } = await requireCurrentOrganization();
  const start = new Date();
  start.setDate(start.getDate() - 6);

  const conversations = await prisma.conversation.findMany({
    where: {
      organizationId: organization.id,
      createdAt: {
        gte: start
      }
    }
  });

  return Array.from({ length: 7 }).map((_, index) => {
    const day = new Date();
    day.setDate(day.getDate() - (6 - index));
    const label = day.toLocaleDateString(undefined, { month: "short", day: "numeric" });
    const count = conversations.filter((conversation) => new Date(conversation.createdAt).toDateString() === day.toDateString()).length;

    return {
      label,
      conversations: count
    };
  });
}
