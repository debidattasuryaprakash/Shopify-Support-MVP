import { jsonOk, withRouteHandler } from "@/lib/errors";
import { parseJsonBody } from "@/lib/http";
import { createCheckoutSession } from "@/lib/services/billing";
import { checkoutSchema } from "@/lib/validators/billing";

export async function POST(request: Request) {
  return withRouteHandler(async () => {
    const payload = await parseJsonBody(request, checkoutSchema);
    const session = await createCheckoutSession(payload.planKey);
    return jsonOk(session);
  }, { route: "billing-checkout" });
}
