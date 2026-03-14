import Link from "next/link";

import { EmptyState } from "@/components/app/empty-state";
import { MetricsCards } from "@/components/app/metrics-cards";
import { UsageMeter } from "@/components/app/usage-meter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { requireCurrentOrganization } from "@/lib/auth/organization";
import { env } from "@/lib/env";
import { demoState } from "@/lib/demo";
import { listConversations } from "@/lib/services/conversations";
import { getAnalyticsSummary } from "@/lib/services/analytics";

export default async function DashboardPage() {
  const { organization } = await requireCurrentOrganization();
  const summary = await getAnalyticsSummary();
  const recentConversations = env.DEMO_MODE
    ? listConversations({}).then((items) => items.slice(0, 5))
    : listConversations({}).then((items) => items.slice(0, 5));
  const resolvedConversations = await recentConversations;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="text-4xl font-semibold text-slate-950">Dashboard</h1>
          <p className="mt-2 text-slate-600">Monitor ticket flow, AI coverage, and workspace health for {organization.name}.</p>
        </div>
        <Button asChild>
          <Link href="/knowledge-base/upload">Add knowledge source</Link>
        </Button>
      </div>
      <MetricsCards
        items={[
          { label: "Total conversations", value: String(summary.totalConversations), hint: "Across inbox, widget, and connected channels." },
          { label: "AI resolved", value: String(summary.aiResolvedCount), hint: "Conversations currently marked as AI answered." },
          { label: "Needs human", value: String(summary.needsHumanCount), hint: "High-friction threads routed to an agent." },
          { label: "Avg response time", value: `${summary.averageResponseTime} ms`, hint: "Average latency from logged AI responses." }
        ]}
      />
      <div className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Recent conversations</CardTitle>
            <Button asChild size="sm" variant="secondary">
              <Link href="/inbox">Open inbox</Link>
            </Button>
          </CardHeader>
          <CardContent className="space-y-4">
            {resolvedConversations.length === 0 ? (
              <EmptyState title="No conversations yet" description="The widget and inbox routes are ready. Start a demo conversation to see threads here." />
            ) : (
              resolvedConversations.map((conversation) => (
                <Link key={conversation.id} className="block rounded-[1.5rem] border border-slate-200 px-4 py-4 transition-colors hover:bg-slate-50" href={`/inbox/${conversation.id}`}>
                  <p className="font-medium text-slate-950">{conversation.subject ?? "Untitled conversation"}</p>
                  <p className="mt-1 text-sm text-slate-500">{conversation.customer?.email ?? demoState.customers[0]?.email ?? "Anonymous visitor"}</p>
                </Link>
              ))
            )}
          </CardContent>
        </Card>
        <UsageMeter label="Included AI usage" limit={summary.planLimit} used={summary.usageThisMonth} warning={summary.usageWarning} overLimit={summary.overLimit} />
      </div>
    </div>
  );
}
