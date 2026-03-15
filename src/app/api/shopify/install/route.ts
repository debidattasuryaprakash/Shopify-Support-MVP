import { parseSearchParams } from "@/lib/http";
import { jsonOk, withRouteHandler } from "@/lib/errors";
import { createShopifyInstallLink } from "@/lib/services/shopify";
import { shopifyInstallSchema } from "@/lib/validators/shopify";

export async function GET(request: Request) {
  return withRouteHandler(async () => {
    const query = parseSearchParams(request, shopifyInstallSchema);
    const result = await createShopifyInstallLink({
      shopDomain: query.shopDomain
    });

    return jsonOk(result);
  }, { route: "shopify-install" });
}
