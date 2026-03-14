import { parseJsonBody } from "@/lib/http";
import { jsonOk, withRouteHandler } from "@/lib/errors";
import { shopifyTestOrderLookupSchema } from "@/lib/validators/shopify";
import { lookupShopifyOrder } from "@/lib/services/shopify";

export async function POST(request: Request) {
  return withRouteHandler(async () => {
    const payload = await parseJsonBody(request, shopifyTestOrderLookupSchema);
    const order = await lookupShopifyOrder(payload);
    return jsonOk(order);
  }, { route: "shopify-test-order-lookup" });
}
