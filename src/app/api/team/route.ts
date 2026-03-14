import { jsonOk, withRouteHandler } from "@/lib/errors";
import { getTeamMembers } from "@/lib/services/team";

export async function GET() {
  return withRouteHandler(async () => {
    const team = await getTeamMembers();
    return jsonOk(team);
  }, { route: "team-list" });
}
