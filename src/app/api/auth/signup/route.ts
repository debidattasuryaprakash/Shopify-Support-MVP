import { withRouteHandler, jsonOk } from "@/lib/errors";
import { parseJsonBody } from "@/lib/http";
import { createUserSession, registerUserWithOrganization } from "@/lib/auth/session";
import { signupSchema } from "@/lib/validators/auth";

export async function POST(request: Request) {
  return withRouteHandler(async () => {
    const payload = await parseJsonBody(request, signupSchema);
    const result = await registerUserWithOrganization(payload);

    await createUserSession({
      userId: result.user.id,
      activeOrganizationId: result.organization.id
    });

    return jsonOk({
      user: {
        id: result.user.id,
        email: result.user.email,
        name: result.user.name
      },
      organization: result.organization
    });
  }, { route: "auth-signup" });
}
