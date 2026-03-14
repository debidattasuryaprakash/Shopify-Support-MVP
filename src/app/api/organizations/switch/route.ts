import { parseJsonBody } from "@/lib/http";
import { jsonOk, withRouteHandler } from "@/lib/errors";
import { requireSession } from "@/lib/auth/session";
import { switchActiveOrganization } from "@/lib/auth/organization";
import { prisma } from "@/lib/prisma";
import { switchOrganizationSchema } from "@/lib/validators/organization";

export async function POST(request: Request) {
  return withRouteHandler(async () => {
    const payload = await parseJsonBody(request, switchOrganizationSchema);
    const session = await requireSession();
    const organization = await switchActiveOrganization(session.userId, payload.organizationId);

    await prisma.session.update({
      where: {
        id: session.id
      },
      data: {
        activeOrganizationId: organization.id
      }
    });

    return jsonOk({
      organization
    });
  }, { route: "organizations-switch" });
}
