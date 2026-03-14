import { OrganizationRole } from "@prisma/client";

import { jsonOk, withRouteHandler } from "@/lib/errors";
import { parseJsonBody } from "@/lib/http";
import { inviteTeamMember } from "@/lib/services/team";
import { inviteTeamMemberSchema } from "@/lib/validators/team";

export async function POST(request: Request) {
  return withRouteHandler(async () => {
    const payload = await parseJsonBody(request, inviteTeamMemberSchema);
    const member = await inviteTeamMember({
      ...payload,
      role: payload.role as OrganizationRole
    });
    return jsonOk(member, { status: 201 });
  }, { route: "team-invite" });
}
