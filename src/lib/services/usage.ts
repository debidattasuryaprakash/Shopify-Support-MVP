import { UsageMetric } from "@prisma/client";

import { getPlanConfig } from "@/config/plans";
import { demoState } from "@/lib/demo";
import { env } from "@/lib/env";
import { prisma } from "@/lib/prisma";

export async function getCurrentUsageSnapshot(organizationId: string, planKey?: string | null) {
  const plan = getPlanConfig(planKey);

  if (env.DEMO_MODE) {
    const used = 254;
    return {
      used,
      limit: plan.aiConversations,
      overLimit: used >= plan.aiConversations,
      warning: used / plan.aiConversations >= 0.8
    };
  }

  const startOfMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
  const records = await prisma.usageRecord.findMany({
    where: {
      organizationId,
      metric: UsageMetric.AI_REPLY,
      periodStart: {
        gte: startOfMonth
      }
    }
  });

  const used = records.reduce((sum, record) => sum + record.quantity, 0);

  return {
    used,
    limit: plan.aiConversations,
    overLimit: used >= plan.aiConversations,
    warning: used / plan.aiConversations >= 0.8
  };
}

export async function recordUsage(input: { organizationId: string; metric: UsageMetric; quantity?: number }) {
  const quantity = input.quantity ?? 1;

  if (env.DEMO_MODE) {
    return {
      recorded: true,
      quantity
    };
  }

  const startOfMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
  const endOfMonth = new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0, 23, 59, 59, 999);

  return prisma.usageRecord.create({
    data: {
      organizationId: input.organizationId,
      metric: input.metric,
      quantity,
      periodStart: startOfMonth,
      periodEnd: endOfMonth
    }
  });
}

export async function getTeamSeatSnapshot(organizationId: string, planKey?: string | null) {
  const plan = getPlanConfig(planKey);

  if (env.DEMO_MODE) {
    return {
      used: demoState.users.length,
      limit: plan.teamMembers,
      overLimit: demoState.users.length > plan.teamMembers
    };
  }

  const used = await prisma.organizationMembership.count({
    where: {
      organizationId
    }
  });

  return {
    used,
    limit: plan.teamMembers,
    overLimit: used > plan.teamMembers
  };
}
