import { withRouteHandler, jsonOk } from "@/lib/errors";
import { parseJsonBody } from "@/lib/http";
import { authenticateWithPassword, createUserSession } from "@/lib/auth/session";
import { loginSchema } from "@/lib/validators/auth";

export async function POST(request: Request) {
  return withRouteHandler(async () => {
    const payload = await parseJsonBody(request, loginSchema);
    const user = await authenticateWithPassword(payload.email, payload.password);
    const activeOrganizationId = user.memberships[0]?.organizationId ?? null;

    await createUserSession({
      userId: user.id,
      activeOrganizationId
    });

    return jsonOk({
      user: {
        id: user.id,
        email: user.email,
        name: user.name
      },
      organizations: user.memberships.map((membership) => ({
        id: membership.organization.id,
        name: membership.organization.name,
        slug: membership.organization.slug,
        role: membership.role
      })),
      activeOrganizationId
    });
  }, { route: "auth-login" });
}
