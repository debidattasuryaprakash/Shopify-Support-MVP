import { jsonOk, withRouteHandler } from "@/lib/errors";
import { getAnalyticsSummary } from "@/lib/services/analytics";

export async function GET() {
  return withRouteHandler(async () => {
    const summary = await getAnalyticsSummary();
    return jsonOk(summary);
  }, { route: "analytics-summary" });
}
