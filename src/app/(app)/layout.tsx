import { redirect } from "next/navigation";
import { AppSidebar } from "@/components/app/app-sidebar";
import { TopNav } from "@/components/app/top-nav";
import { requireSession } from "@/lib/auth/session";

export default async function AuthenticatedLayout({ children }: { children: React.ReactNode }) {
  const session = await requireSession().catch(() => null);

  if (!session) {
    redirect("/login");
  }

  const activeOrganizationId = session.activeOrganizationId ?? session.user.memberships[0]?.organizationId ?? "";

  return (
    <div className="flex min-h-screen bg-[radial-gradient(circle_at_top,rgba(56,189,248,0.10),transparent_24%),linear-gradient(180deg,#f8fafc_0%,#eef6ff_100%)]">
      <AppSidebar />
      <div className="flex flex-1 flex-col px-4 py-4 lg:px-6">
        <TopNav
          activeOrganizationId={activeOrganizationId}
          organizations={session.user.memberships.map((membership) => ({
            id: membership.organization.id,
            name: membership.organization.name,
            role: membership.role
          }))}
          userName={session.user.name ?? session.user.email}
        />
        <div className="mt-6 flex-1">{children}</div>
      </div>
    </div>
  );
}
