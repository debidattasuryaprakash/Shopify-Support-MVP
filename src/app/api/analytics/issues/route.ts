import { jsonOk, withRouteHandler } from "@/lib/errors";
import { getAnalyticsIssues } from "@/lib/services/analytics";

export async function GET() {
  return withRouteHandler(async () => {
    const issues = await getAnalyticsIssues();
    return jsonOk(issues);
  }, { route: "analytics-issues" });
}
