export const planCatalog = {
  starter: {
    key: "starter",
    name: "Starter",
    priceMonthly: 29,
    aiConversations: 500,
    teamMembers: 2
  },
  growth: {
    key: "growth",
    name: "Growth",
    priceMonthly: 79,
    aiConversations: 2000,
    teamMembers: 5
  },
  pro: {
    key: "pro",
    name: "Pro",
    priceMonthly: 199,
    aiConversations: 10000,
    teamMembers: 20
  }
} as const;

export type PlanKey = keyof typeof planCatalog;

export function getPlanConfig(planKey: string | null | undefined) {
  return planCatalog[(planKey ?? "starter") as PlanKey] ?? planCatalog.starter;
}
