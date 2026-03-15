import { OrganizationRole, Prisma } from "@prisma/client";
import { cookies } from "next/headers";

import { requireCurrentOrganization } from "@/lib/auth/organization";
import { decryptValue, encryptValue, signValue, verifySignedValue } from "@/lib/crypto";
import { demoState } from "@/lib/demo";
import { env } from "@/lib/env";
import { AppError } from "@/lib/errors";
import { logger } from "@/lib/logger";
import { prisma } from "@/lib/prisma";
import {
  buildShopifyInstallUrl,
  createShopifyOAuthState,
  getShopifyProvider,
  parseShopifyOAuthState,
  verifyShopifyCallbackSignature
} from "@/lib/services/shopify-provider";

const SHOPIFY_OAUTH_COOKIE = "supportbase_shopify_oauth";

function getShopifyEncryptionSecret() {
  return env.SHOPIFY_ENCRYPTION_SECRET ?? env.SESSION_SECRET;
}

function encryptShopifyAccessToken(accessToken: string) {
  return encryptValue(accessToken, getShopifyEncryptionSecret());
}

function decryptShopifyAccessToken(accessToken: string) {
  return decryptValue(accessToken, getShopifyEncryptionSecret());
}

export async function connectShopifyStore(input: { shopDomain: string; accessToken?: string; provider: "mock" | "shopify" }) {
  if (env.DEMO_MODE) {
    demoState.shopifyConnections[0] = {
      ...demoState.shopifyConnections[0],
      shopDomain: input.shopDomain,
      provider: input.provider,
      updatedAt: new Date()
    };

    return demoState.shopifyConnections[0];
  }

  const { organization } = await requireCurrentOrganization(OrganizationRole.ADMIN);
  const provider = getShopifyProvider(input.provider);
  const validation = await provider.validateConnection(input);
  const existingConnection = await prisma.shopifyConnection.findUnique({
    where: {
      shopDomain: input.shopDomain
    }
  });

  if (existingConnection && existingConnection.organizationId !== organization.id) {
    throw new AppError("That Shopify store is already connected to another workspace.", 409, "SHOPIFY_STORE_IN_USE");
  }

  const connection = await prisma.shopifyConnection.upsert({
    where: {
      shopDomain: input.shopDomain
    },
    update: {
      organizationId: organization.id,
      accessToken: input.accessToken ? encryptShopifyAccessToken(input.accessToken) : undefined,
      provider: input.provider,
      scopes: validation.scopes,
      metadata: validation.metadata as Prisma.InputJsonValue,
      status: validation.status,
      connectedAt: new Date(),
      lastSyncAt: new Date()
    },
    create: {
      organizationId: organization.id,
      shopDomain: input.shopDomain,
      accessToken: input.accessToken ? encryptShopifyAccessToken(input.accessToken) : undefined,
      provider: input.provider,
      scopes: validation.scopes,
      metadata: validation.metadata as Prisma.InputJsonValue,
      status: validation.status,
      connectedAt: new Date(),
      lastSyncAt: new Date()
    }
  });

  return connection;
}

export async function createShopifyInstallLink(input: { shopDomain: string }) {
  if (env.DEMO_MODE) {
    return { url: `/shopify?connected=demo&shop=${encodeURIComponent(input.shopDomain)}` };
  }

  const { organization, session } = await requireCurrentOrganization(OrganizationRole.ADMIN);
  const state = createShopifyOAuthState({
    organizationId: organization.id,
    userId: session.userId,
    returnPath: "/shopify"
  });
  const signature = signValue(state, env.SESSION_SECRET);
  const cookieStore = await cookies();

  cookieStore.set(SHOPIFY_OAUTH_COOKIE, JSON.stringify({
    state,
    signature,
    shopDomain: input.shopDomain,
    organizationId: organization.id
  }), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 10
  });

  return {
    url: buildShopifyInstallUrl({
      shopDomain: input.shopDomain,
      state
    })
  };
}

export async function completeShopifyOAuthCallback(input: {
  code: string;
  hmac: string;
  host: string;
  shop: string;
  state: string;
  timestamp: string;
}) {
  if (env.DEMO_MODE) {
    return "/shopify?connected=demo";
  }

  if (!verifyShopifyCallbackSignature(input)) {
    throw new AppError("Shopify callback signature could not be verified.", 400, "SHOPIFY_HMAC_INVALID");
  }

  const cookieStore = await cookies();
  const oauthCookie = cookieStore.get(SHOPIFY_OAUTH_COOKIE)?.value;

  if (!oauthCookie) {
    throw new AppError("Shopify OAuth session expired. Start the install again.", 400, "SHOPIFY_OAUTH_EXPIRED");
  }

  const parsedCookie = JSON.parse(oauthCookie) as {
    state: string;
    signature: string;
    shopDomain: string;
    organizationId: string;
  };

  cookieStore.delete(SHOPIFY_OAUTH_COOKIE);

  if (parsedCookie.state !== input.state || !verifySignedValue(parsedCookie.state, parsedCookie.signature, env.SESSION_SECRET)) {
    throw new AppError("Shopify OAuth state could not be verified.", 400, "SHOPIFY_STATE_INVALID");
  }

  const context = parseShopifyOAuthState(input.state);

  if (context.organizationId !== parsedCookie.organizationId || parsedCookie.shopDomain !== input.shop) {
    throw new AppError("Shopify OAuth context did not match the installation request.", 400, "SHOPIFY_CONTEXT_MISMATCH");
  }

  const existingConnection = await prisma.shopifyConnection.findUnique({
    where: {
      shopDomain: input.shop
    }
  });

  if (existingConnection && existingConnection.organizationId !== context.organizationId) {
    throw new AppError("That Shopify store is already connected to another workspace.", 409, "SHOPIFY_STORE_IN_USE");
  }

  const provider = getShopifyProvider("shopify");
  if (!provider.exchangeCodeForAccessToken) {
    throw new AppError("Shopify OAuth provider is not available.", 500, "SHOPIFY_OAUTH_NOT_READY");
  }

  const exchange = await provider.exchangeCodeForAccessToken({
    shopDomain: input.shop,
    code: input.code
  });
  const validation = await provider.validateConnection({
    shopDomain: input.shop,
    accessToken: exchange.accessToken
  });

  await prisma.shopifyConnection.upsert({
    where: {
      shopDomain: input.shop
    },
    update: {
      organizationId: context.organizationId,
      accessToken: encryptShopifyAccessToken(exchange.accessToken),
      provider: "shopify",
      scopes: exchange.scopes.length ? exchange.scopes : validation.scopes,
      metadata: {
        ...(validation.metadata as Record<string, unknown>),
        host: input.host,
        installedVia: "oauth"
      } as Prisma.InputJsonValue,
      status: validation.status,
      connectedAt: new Date(),
      lastSyncAt: new Date()
    },
    create: {
      organizationId: context.organizationId,
      shopDomain: input.shop,
      accessToken: encryptShopifyAccessToken(exchange.accessToken),
      provider: "shopify",
      scopes: exchange.scopes.length ? exchange.scopes : validation.scopes,
      metadata: {
        ...(validation.metadata as Record<string, unknown>),
        host: input.host,
        installedVia: "oauth"
      } as Prisma.InputJsonValue,
      status: validation.status,
      connectedAt: new Date(),
      lastSyncAt: new Date()
    }
  });

  logger.info("Shopify OAuth completed", {
    organizationId: context.organizationId,
    shopDomain: input.shop
  });

  return `${context.returnPath ?? "/shopify"}?connected=shopify`;
}

export async function getShopifyStatus() {
  if (env.DEMO_MODE) {
    return demoState.shopifyConnections;
  }

  const { organization } = await requireCurrentOrganization();

  return prisma.shopifyConnection.findMany({
    where: {
      organizationId: organization.id
    },
    orderBy: {
      createdAt: "desc"
    }
  });
}

export async function lookupShopifyOrder(input: { orderName: string; email?: string }) {
  if (env.DEMO_MODE) {
    return {
      orderName: input.orderName,
      fulfillmentStatus: "in_transit",
      financialStatus: "paid",
      customerEmail: input.email,
      lineItems: [{ title: "Pilot Thread Tee", quantity: 1 }]
    };
  }

  const { organization } = await requireCurrentOrganization();

  const connection = await prisma.shopifyConnection.findFirst({
    where: {
      organizationId: organization.id
    },
    orderBy: {
      connectedAt: "desc"
    }
  });

  if (!connection) {
    throw new AppError("Connect a Shopify store before testing order lookup.", 400, "SHOPIFY_NOT_CONNECTED");
  }

  const provider = getShopifyProvider(connection.provider === "shopify" ? "shopify" : "mock");

  return provider.lookupOrder({
    shopDomain: connection.shopDomain,
    orderName: input.orderName,
    email: input.email,
    accessToken: connection.accessToken ? decryptShopifyAccessToken(connection.accessToken) : undefined
  });
}
