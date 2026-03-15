import { EmptyState } from "@/components/app/empty-state";
import { AnalyticsCharts } from "@/components/app/analytics-chart";
import { MetricsCards } from "@/components/app/metrics-cards";
import { getAnalyticsIssues, getAnalyticsSummary, getAnalyticsTrends } from "@/lib/services/analytics";

export default async function AnalyticsPage() {
  const [summary, issues, trends] = await Promise.all([getAnalyticsSummary(), getAnalyticsIssues(), getAnalyticsTrends()]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-4xl font-semibold text-slate-950">Analytics</h1>
        <p className="mt-2 text-slate-600">Track workload, AI coverage, escalation volume, and trending support issues.</p>
      </div>
      <MetricsCards
        items={[
          { label: "Total conversations", value: String(summary.totalConversations), hint: "Conversation volume across the workspace." },
          { label: "AI resolved count", value: String(summary.aiResolvedCount), hint: "Threads marked as AI answered." },
          { label: "Needs-human count", value: String(summary.needsHumanCount), hint: "Threads escalated due to complexity or low confidence." },
          { label: "Usage this month", value: String(summary.usageThisMonth), hint: "Current total usage records in the billing period." }
        ]}
      />
      {summary.totalConversations === 0 ? (
        <EmptyState title="No analytics yet" description="Analytics will populate after conversations, AI responses, and usage records start flowing through the workspace." />
      ) : (
        <AnalyticsCharts issues={issues} trends={trends} />
      )}
    </div>
  );
}
