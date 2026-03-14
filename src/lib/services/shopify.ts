import { OrganizationRole, Prisma } from "@prisma/client";

import { requireCurrentOrganization } from "@/lib/auth/organization";
import { demoState } from "@/lib/demo";
import { env } from "@/lib/env";
import { AppError } from "@/lib/errors";
import { prisma } from "@/lib/prisma";
import { getShopifyProvider } from "@/lib/services/shopify-provider";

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

  const connection = await prisma.shopifyConnection.upsert({
    where: {
      shopDomain: input.shopDomain
    },
    update: {
      organizationId: organization.id,
      accessToken: input.accessToken,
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
      accessToken: input.accessToken,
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
    email: input.email
  });
}
