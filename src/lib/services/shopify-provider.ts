import { createHmac, timingSafeEqual } from "node:crypto";

import { ProcessingStatus } from "@prisma/client";

import { env } from "@/lib/env";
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

export type ShopifyInstallContext = {
  organizationId: string;
  userId: string;
  returnPath?: string;
};

export interface ShopifyProvider {
  validateConnection(input: { shopDomain: string; accessToken?: string }): Promise<{
    scopes: string[];
    metadata: Record<string, unknown>;
    status: ProcessingStatus;
  }>;
  lookupOrder(input: { shopDomain: string; orderName: string; email?: string; accessToken?: string }): Promise<ShopifyOrderLookupResult>;
  exchangeCodeForAccessToken?(input: { shopDomain: string; code: string }): Promise<{
    accessToken: string;
    scopes: string[];
  }>;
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

class ShopifyOAuthProvider implements ShopifyProvider {
  private requireConfig() {
    if (!env.SHOPIFY_API_KEY || !env.SHOPIFY_API_SECRET) {
      throw new AppError("Shopify OAuth is not configured. Add SHOPIFY_API_KEY and SHOPIFY_API_SECRET first.", 500, "SHOPIFY_CONFIG_MISSING");
    }
  }

  async exchangeCodeForAccessToken(input: { shopDomain: string; code: string }) {
    this.requireConfig();

    const response = await fetch(`https://${input.shopDomain}/admin/oauth/access_token`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json"
      },
      body: JSON.stringify({
        client_id: env.SHOPIFY_API_KEY,
        client_secret: env.SHOPIFY_API_SECRET,
        code: input.code
      })
    });

    if (!response.ok) {
      throw new AppError("Shopify token exchange failed.", 502, "SHOPIFY_TOKEN_EXCHANGE_FAILED", { status: response.status });
    }

    const payload = (await response.json()) as { access_token?: string; scope?: string };

    if (!payload.access_token) {
      throw new AppError("Shopify token exchange did not return an access token.", 502, "SHOPIFY_TOKEN_MISSING");
    }

    return {
      accessToken: payload.access_token,
      scopes: payload.scope?.split(",").map((scope) => scope.trim()).filter(Boolean) ?? env.SHOPIFY_SCOPES.split(",").map((scope) => scope.trim())
    };
  }

  async validateConnection(input: { shopDomain: string; accessToken?: string }) {
    this.requireConfig();

    if (!input.accessToken) {
      throw new AppError("A Shopify access token is required for live validation.", 400, "SHOPIFY_ACCESS_TOKEN_MISSING");
    }

    const response = await fetch(`https://${input.shopDomain}/admin/api/${env.SHOPIFY_API_VERSION}/shop.json`, {
      method: "GET",
      headers: {
        "X-Shopify-Access-Token": input.accessToken,
        Accept: "application/json"
      },
      cache: "no-store"
    });

    if (!response.ok) {
      throw new AppError("Shopify shop validation failed.", 502, "SHOPIFY_VALIDATION_FAILED", { status: response.status });
    }

    const payload = (await response.json()) as {
      shop?: {
        id?: number;
        name?: string;
        email?: string;
        myshopify_domain?: string;
        plan_name?: string;
        primary_domain?: { host?: string };
      };
    };

    return {
      scopes: env.SHOPIFY_SCOPES.split(",").map((scope) => scope.trim()).filter(Boolean),
      metadata: {
        mode: "oauth",
        shopId: payload.shop?.id ?? null,
        shopName: payload.shop?.name ?? input.shopDomain,
        email: payload.shop?.email ?? null,
        myshopifyDomain: payload.shop?.myshopify_domain ?? input.shopDomain,
        primaryDomain: payload.shop?.primary_domain?.host ?? null,
        planName: payload.shop?.plan_name ?? null
      },
      status: ProcessingStatus.COMPLETED
    };
  }

  async lookupOrder(input: { shopDomain: string; orderName: string; email?: string; accessToken?: string }) {
    this.requireConfig();

    if (!input.accessToken) {
      throw new AppError("A Shopify access token is required to look up orders.", 400, "SHOPIFY_ACCESS_TOKEN_MISSING");
    }

    const searchTerms = [`name:${input.orderName}`];

    if (input.email) {
      searchTerms.push(`email:${input.email}`);
    }

    const response = await fetch(
      `https://${input.shopDomain}/admin/api/${env.SHOPIFY_API_VERSION}/orders.json?status=any&limit=1&fields=name,display_fulfillment_status,financial_status,email,line_items&query=${encodeURIComponent(searchTerms.join(" "))}`,
      {
        method: "GET",
        headers: {
          "X-Shopify-Access-Token": input.accessToken,
          Accept: "application/json"
        },
        cache: "no-store"
      }
    );

    if (!response.ok) {
      throw new AppError("Shopify order lookup failed.", 502, "SHOPIFY_LOOKUP_FAILED", { status: response.status });
    }

    const payload = (await response.json()) as {
      orders?: Array<{
        name: string;
        display_fulfillment_status?: string | null;
        financial_status?: string | null;
        email?: string | null;
        line_items?: Array<{ title?: string | null; quantity?: number | null }>;
      }>;
    };

    const order = payload.orders?.[0];

    if (!order) {
      throw new AppError("No Shopify order matched that lookup.", 404, "SHOPIFY_ORDER_NOT_FOUND");
    }

    return {
      orderName: order.name,
      fulfillmentStatus: order.display_fulfillment_status ?? "unfulfilled",
      financialStatus: order.financial_status ?? "unknown",
      customerEmail: order.email ?? input.email,
      lineItems: (order.line_items ?? []).map((item) => ({
        title: item.title ?? "Untitled item",
        quantity: item.quantity ?? 1
      }))
    };
  }
}

function normalizeShopDomain(shopDomain: string) {
  return shopDomain.trim().toLowerCase();
}

export function buildShopifyInstallUrl(input: { shopDomain: string; state: string }) {
  if (!env.SHOPIFY_API_KEY) {
    throw new AppError("Shopify OAuth is not configured. Add SHOPIFY_API_KEY first.", 500, "SHOPIFY_CONFIG_MISSING");
  }

  const redirectUri = `${env.NEXT_PUBLIC_APP_URL}/api/shopify/callback`;
  const url = new URL(`https://${normalizeShopDomain(input.shopDomain)}/admin/oauth/authorize`);

  url.searchParams.set("client_id", env.SHOPIFY_API_KEY);
  url.searchParams.set("scope", env.SHOPIFY_SCOPES);
  url.searchParams.set("redirect_uri", redirectUri);
  url.searchParams.set("state", input.state);

  return url.toString();
}

export function createShopifyOAuthState(context: ShopifyInstallContext) {
  return Buffer.from(JSON.stringify(context)).toString("base64url");
}

export function parseShopifyOAuthState(state: string) {
  try {
    const decoded = JSON.parse(Buffer.from(state, "base64url").toString("utf8")) as ShopifyInstallContext;
    return decoded;
  } catch {
    throw new AppError("Shopify OAuth state is invalid.", 400, "SHOPIFY_STATE_INVALID");
  }
}

export function verifyShopifyCallbackSignature(params: Record<string, string>) {
  if (!env.SHOPIFY_API_SECRET) {
    throw new AppError("Shopify OAuth is not configured. Add SHOPIFY_API_SECRET first.", 500, "SHOPIFY_CONFIG_MISSING");
  }

  const hmac = params.hmac;

  if (!hmac) {
    throw new AppError("Shopify callback is missing its signature.", 400, "SHOPIFY_HMAC_MISSING");
  }

  const pairs = Object.entries(params)
    .filter(([key]) => key !== "hmac" && key !== "signature")
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([key, value]) => `${key}=${value}`);

  const digest = createHmac("sha256", env.SHOPIFY_API_SECRET).update(pairs.join("&")).digest("hex");
  const hmacBuffer = Buffer.from(hmac);
  const digestBuffer = Buffer.from(digest);

  if (hmacBuffer.length !== digestBuffer.length) {
    return false;
  }

  return timingSafeEqual(hmacBuffer, digestBuffer);
}

export function getShopifyProvider(provider: "mock" | "shopify"): ShopifyProvider {
  return provider === "shopify" ? new ShopifyOAuthProvider() : new MockShopifyProvider();
}
