import { EmptyState } from "@/components/app/empty-state";
import { RoleBadge } from "@/components/app/role-badge";
import { TeamInviteCard } from "@/components/app/team-invite-card";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getActiveSubscriptionForOrganization, getPlanSummary } from "@/lib/services/billing";
import { requireCurrentOrganization } from "@/lib/auth/organization";
import { getTeamMembers } from "@/lib/services/team";

export default async function TeamPage() {
  const { organization } = await requireCurrentOrganization();
  const [team, subscription] = await Promise.all([getTeamMembers(), getActiveSubscriptionForOrganization(organization.id)]);
  const plan = getPlanSummary(subscription?.planKey);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-4xl font-semibold text-slate-950">Team</h1>
        <p className="mt-2 text-slate-600">Invite agents, review access roles, and keep the workspace scoped to the right team.</p>
      </div>
      <TeamInviteCard seatLimit={plan.teamMembers} seatsUsed={team.length} />
      <Card>
        <CardHeader>
          <CardTitle>Workspace members</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {team.length === 0 ? (
            <EmptyState title="No teammates yet" description="Invite your first agent to start routing conversations and sharing the support workload." />
          ) : (
            team.map((member) => (
              <div key={member.id} className="flex items-center justify-between rounded-[1.5rem] border border-slate-200 px-4 py-4">
                <div>
                  <p className="font-medium text-slate-950">{member.user.name ?? member.user.email}</p>
                  <p className="text-sm text-slate-500">{member.user.email}</p>
                </div>
                <RoleBadge role={member.role} />
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
