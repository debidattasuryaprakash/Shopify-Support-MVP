import { ProcessingStatus } from "@prisma/client";

import { AppError } from "@/lib/errors";

export type ShopifyOrderLookupResult = {
  orderName: string;
  fulfillmentStatus: string;
  financialStatus: string;
  customerEmail?: string;
  lineItems: Array<{
    title: string;
    quantity: number;
  }>;
};

export interface ShopifyProvider {
  validateConnection(input: { shopDomain: string; accessToken?: string }): Promise<{
    scopes: string[];
    metadata: Record<string, unknown>;
    status: ProcessingStatus;
  }>;
  lookupOrder(input: { shopDomain: string; orderName: string; email?: string }): Promise<ShopifyOrderLookupResult>;
}

class MockShopifyProvider implements ShopifyProvider {
  async validateConnection(input: { shopDomain: string; accessToken?: string }) {
    return {
      scopes: ["read_products", "read_customers", "read_orders"],
      metadata: {
        mode: "mock",
        verifiedShop: input.shopDomain,
        tokenPresent: Boolean(input.accessToken)
      },
      status: ProcessingStatus.COMPLETED
    };
  }

  async lookupOrder(input: { shopDomain: string; orderName: string; email?: string }) {
    return {
      orderName: input.orderName,
      fulfillmentStatus: "in_transit",
      financialStatus: "paid",
      customerEmail: input.email,
      lineItems: [
        {
          title: `Mock order from ${input.shopDomain}`,
          quantity: 1
        }
      ]
    };
  }
}

class PlaceholderOAuthProvider implements ShopifyProvider {
  async validateConnection(_: { shopDomain: string; accessToken?: string }): Promise<{
    scopes: string[];
    metadata: Record<string, unknown>;
    status: ProcessingStatus;
  }> {
    throw new AppError("Full Shopify OAuth is not wired yet. Use the mock provider for local development.", 501, "SHOPIFY_OAUTH_NOT_READY");
  }

  async lookupOrder(_: { shopDomain: string; orderName: string; email?: string }): Promise<ShopifyOrderLookupResult> {
    throw new AppError("Live Shopify order lookup is not wired yet. Use the mock provider connection.", 501, "SHOPIFY_OAUTH_NOT_READY");
  }
}

export function getShopifyProvider(provider: "mock" | "shopify") {
  return provider === "shopify" ? new PlaceholderOAuthProvider() : new MockShopifyProvider();
}
