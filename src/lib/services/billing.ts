import { SubscriptionStatus } from "@prisma/client";

import { getPlanConfig } from "@/config/plans";
import { requireCurrentOrganization } from "@/lib/auth/organization";
import { demoState } from "@/lib/demo";
import { env } from "@/lib/env";
import { AppError } from "@/lib/errors";
import { prisma } from "@/lib/prisma";
import { getStripeClient, getStripePriceId } from "@/lib/stripe";

function isStripeIndiaExportRestriction(error: unknown) {
  return error instanceof Error && error.message.toLowerCase().includes("only registered indian businesses can accept international payments");
}

async function ensureStripeCustomer(params: { organizationId: string; organizationName: string; email?: string | null }) {
  const stripe = getStripeClient();

  if (!stripe) {
    return null;
  }

  const organization = await prisma.organization.findUniqueOrThrow({
    where: {
      id: params.organizationId
    }
  });

  if (organization.stripeCustomerId) {
    return organization.stripeCustomerId;
  }

  const customer = await stripe.customers.create({
    name: params.organizationName,
    email: params.email ?? undefined,
    metadata: {
      organizationId: params.organizationId
    }
  });

  await prisma.organization.update({
    where: {
      id: params.organizationId
    },
    data: {
      stripeCustomerId: customer.id
    }
  });

  return customer.id;
}

export async function createCheckoutSession(planKey: "starter" | "growth" | "pro") {
  const { organization, session } = await requireCurrentOrganization();
  const stripe = getStripeClient();

  if (env.DEMO_MODE || !stripe) {
    return {
      url: `/billing?checkout=demo&plan=${planKey}`
    };
  }

  const priceId = getStripePriceId(planKey);

  if (!priceId) {
    throw new AppError(`Stripe price ID is not configured for ${planKey}.`, 500, "STRIPE_PRICE_MISSING");
  }

  const customerId = await ensureStripeCustomer({
    organizationId: organization.id,
    organizationName: organization.name,
    email: session.user.email
  });

  let checkoutSession;

  try {
    checkoutSession = await stripe.checkout.sessions.create({
      mode: "subscription",
      success_url: `${env.NEXT_PUBLIC_APP_URL}/billing?checkout=success`,
      cancel_url: `${env.NEXT_PUBLIC_APP_URL}/billing?checkout=cancelled`,
      customer: customerId ?? undefined,
      client_reference_id: organization.id,
      line_items: [
        {
          price: priceId,
          quantity: 1
        }
      ],
      metadata: {
        organizationId: organization.id,
        planKey
      }
    });
  } catch (error) {
    if (isStripeIndiaExportRestriction(error) && env.NEXT_PUBLIC_APP_URL.includes("localhost")) {
      return {
        url: `/billing?checkout=restricted_india&plan=${planKey}`
      };
    }

    throw error;
  }

  await prisma.subscription.upsert({
    where: {
      checkoutSessionId: checkoutSession.id
    },
    update: {
      organizationId: organization.id,
      checkoutSessionId: checkoutSession.id,
      planKey,
      status: SubscriptionStatus.INCOMPLETE
    },
    create: {
      organizationId: organization.id,
      checkoutSessionId: checkoutSession.id,
      planKey,
      status: SubscriptionStatus.INCOMPLETE
    }
  });

  return {
    url: checkoutSession.url
  };
}

export async function createBillingPortalSession() {
  const { organization } = await requireCurrentOrganization();
  const stripe = getStripeClient();

  if (env.DEMO_MODE || !stripe) {
    return {
      url: "/billing?portal=demo"
    };
  }

  if (!organization.stripeCustomerId) {
    throw new AppError("No Stripe customer is attached to this organization yet.", 400, "STRIPE_CUSTOMER_MISSING");
  }

  let portal;

  try {
    portal = await stripe.billingPortal.sessions.create({
      customer: organization.stripeCustomerId,
      return_url: env.STRIPE_BILLING_PORTAL_RETURN_URL ?? `${env.NEXT_PUBLIC_APP_URL}/billing`
    });
  } catch (error) {
    if (isStripeIndiaExportRestriction(error) && env.NEXT_PUBLIC_APP_URL.includes("localhost")) {
      return {
        url: "/billing?portal=restricted_india"
      };
    }

    throw error;
  }

  return {
    url: portal.url
  };
}

export async function getActiveSubscriptionForOrganization(organizationId: string) {
  if (env.DEMO_MODE) {
    return demoState.subscription;
  }

  return prisma.subscription.findFirst({
    where: {
      organizationId
    },
    orderBy: {
      updatedAt: "desc"
    }
  });
}

export async function syncStripeSubscriptionFromWebhook(input: {
  organizationId?: string | null;
  stripeCustomerId?: string | null;
  stripeSubscriptionId: string;
  checkoutSessionId?: string | null;
  planKey?: string | null;
  status: SubscriptionStatus;
  currentPeriodStart?: Date | null;
  currentPeriodEnd?: Date | null;
  cancelAtPeriodEnd?: boolean | null;
}) {
  if (env.DEMO_MODE) {
    demoState.subscription.planKey = input.planKey ?? demoState.subscription.planKey;
    demoState.subscription.status = input.status;
    demoState.subscription.updatedAt = new Date();
    return demoState.subscription;
  }

  let organizationId = input.organizationId ?? null;

  if (!organizationId && input.stripeCustomerId) {
    const organization = await prisma.organization.findFirst({
      where: {
        stripeCustomerId: input.stripeCustomerId
      }
    });
    organizationId = organization?.id ?? null;
  }

  if (!organizationId) {
    throw new AppError("Unable to resolve organization for Stripe webhook.", 400, "STRIPE_ORG_NOT_FOUND");
  }

  const resolvedPlanKey = input.planKey ?? "starter";
  const plan = getPlanConfig(resolvedPlanKey);

  return prisma.subscription.upsert({
    where: {
      externalId: input.stripeSubscriptionId
    },
    update: {
      organizationId,
      checkoutSessionId: input.checkoutSessionId ?? undefined,
      planKey: input.planKey ?? undefined,
      seats: plan.teamMembers,
      status: input.status,
      currentPeriodStart: input.currentPeriodStart ?? undefined,
      currentPeriodEnd: input.currentPeriodEnd ?? undefined,
      cancelAtPeriodEnd: input.cancelAtPeriodEnd ?? undefined
    },
    create: {
      organizationId,
      externalId: input.stripeSubscriptionId,
      checkoutSessionId: input.checkoutSessionId ?? undefined,
      planKey: resolvedPlanKey,
      seats: plan.teamMembers,
      status: input.status,
      currentPeriodStart: input.currentPeriodStart ?? undefined,
      currentPeriodEnd: input.currentPeriodEnd ?? undefined,
      cancelAtPeriodEnd: input.cancelAtPeriodEnd ?? undefined
    }
  });
}

export function getPlanSummary(planKey: string | null | undefined) {
  return getPlanConfig(planKey);
}
