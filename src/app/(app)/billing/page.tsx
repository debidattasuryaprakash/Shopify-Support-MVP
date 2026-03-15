import { getPlanSummary } from "@/lib/services/billing";
import { BillingActions } from "@/components/app/billing-actions";
import { StatusBadge } from "@/components/app/status-badge";
import { UsageMeter } from "@/components/app/usage-meter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { requireCurrentOrganization } from "@/lib/auth/organization";
import { demoState } from "@/lib/demo";
import { env } from "@/lib/env";
import { prisma } from "@/lib/prisma";
import { getAnalyticsSummary } from "@/lib/services/analytics";

type BillingPageProps = {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
};

export default async function BillingPage({ searchParams }: BillingPageProps) {
  const { organization } = await requireCurrentOrganization();
  const resolvedSearchParams = searchParams ? await searchParams : {};
  const checkoutState = typeof resolvedSearchParams.checkout === "string" ? resolvedSearchParams.checkout : undefined;
  const portalState = typeof resolvedSearchParams.portal === "string" ? resolvedSearchParams.portal : undefined;
  const [summary, subscription] = await Promise.all([
    getAnalyticsSummary(),
    env.DEMO_MODE ? Promise.resolve(demoState.subscription) : prisma.subscription.findFirst({ where: { organizationId: organization.id }, orderBy: { createdAt: "desc" } })
  ]);
  const plan = getPlanSummary(subscription?.planKey);
  const stripeRestrictionMessage =
    checkoutState === "restricted_india" || portalState === "restricted_india"
      ? "Stripe blocked the live billing action for this local test because Indian international payment rules require a registered business setup. The rest of the product is still fine to test locally."
      : null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-4xl font-semibold text-slate-950">Billing</h1>
        <p className="mt-2 text-slate-600">Review your current plan, usage, and upgrade path.</p>
      </div>
      {stripeRestrictionMessage ? (
        <Card className="border-amber-200 bg-amber-50">
          <CardContent className="p-4 text-sm text-amber-900">{stripeRestrictionMessage}</CardContent>
        </Card>
      ) : null}
      <div className="grid gap-6 xl:grid-cols-[1fr_0.9fr]">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Current plan</CardTitle>
            {subscription ? <StatusBadge status={subscription.status} /> : null}
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-3xl font-semibold text-slate-950">{plan.name}</p>
            <p className="text-sm text-slate-600">Seats: {subscription?.seats ?? 1}</p>
            <p className="text-sm text-slate-600">${plan.priceMonthly}/month • {plan.aiConversations} AI conversations • {plan.teamMembers} team members</p>
            <BillingActions currentPlanKey={subscription?.planKey ?? "starter"} />
          </CardContent>
        </Card>
        <UsageMeter label="AI replies included this month" limit={summary.planLimit} used={summary.usageThisMonth} warning={summary.usageWarning} overLimit={summary.overLimit} />
      </div>
    </div>
  );
}
