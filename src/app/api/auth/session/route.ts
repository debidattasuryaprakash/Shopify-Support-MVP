import { getCurrentSession } from "@/lib/auth/session";
import { jsonOk, withRouteHandler } from "@/lib/errors";

export async function GET() {
  return withRouteHandler(async () => {
    const session = await getCurrentSession();

    return jsonOk({
      authenticated: Boolean(session),
      session: session
        ? {
            user: {
              id: session.user.id,
              email: session.user.email,
              name: session.user.name
            },
            activeOrganizationId: session.activeOrganizationId ?? session.user.memberships[0]?.organizationId ?? null,
            organizations: session.user.memberships.map((membership: (typeof session.user.memberships)[number]) => ({
              id: membership.organization.id,
              name: membership.organization.name,
              slug: membership.organization.slug,
              role: membership.role
            }))
          }
        : null
    });
  }, { route: "auth-session" });
}
