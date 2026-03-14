import { jsonOk, withRouteHandler } from "@/lib/errors";
import { createBillingPortalSession } from "@/lib/services/billing";

export async function POST() {
  return withRouteHandler(async () => {
    const session = await createBillingPortalSession();
    return jsonOk(session);
  }, { route: "billing-portal" });
}
