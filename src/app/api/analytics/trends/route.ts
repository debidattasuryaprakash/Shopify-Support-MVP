import { jsonOk, withRouteHandler } from "@/lib/errors";
import { getAnalyticsTrends } from "@/lib/services/analytics";

export async function GET() {
  return withRouteHandler(async () => {
    const trends = await getAnalyticsTrends();
    return jsonOk(trends);
  }, { route: "analytics-trends" });
}
