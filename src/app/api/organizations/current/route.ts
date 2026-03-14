import { requireCurrentOrganization } from "@/lib/auth/organization";
import { jsonOk, withRouteHandler } from "@/lib/errors";

export async function GET() {
  return withRouteHandler(async () => {
    const { session, organization, membership } = await requireCurrentOrganization();

    return jsonOk({
      organization,
      membership,
      organizations: session.user.memberships.map((item: (typeof session.user.memberships)[number]) => ({
        id: item.organization.id,
        name: item.organization.name,
        slug: item.organization.slug,
        role: item.role
      }))
    });
  }, { route: "organizations-current" });
}
