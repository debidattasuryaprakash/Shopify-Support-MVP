import { jsonOk, withRouteHandler } from "@/lib/errors";
import { getShopifyStatus } from "@/lib/services/shopify";

export async function GET() {
  return withRouteHandler(async () => {
    const connections = await getShopifyStatus();
    return jsonOk(connections);
  }, { route: "shopify-status" });
}
