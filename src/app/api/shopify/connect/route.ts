import { parseJsonBody } from "@/lib/http";
import { jsonOk, withRouteHandler } from "@/lib/errors";
import { shopifyConnectSchema } from "@/lib/validators/shopify";
import { connectShopifyStore } from "@/lib/services/shopify";

export async function POST(request: Request) {
  return withRouteHandler(async () => {
    const payload = await parseJsonBody(request, shopifyConnectSchema);
    const connection = await connectShopifyStore({
      shopDomain: payload.shopDomain,
      accessToken: payload.accessToken,
      provider: payload.provider ?? "mock"
    });
    return jsonOk(connection);
  }, { route: "shopify-connect" });
}
