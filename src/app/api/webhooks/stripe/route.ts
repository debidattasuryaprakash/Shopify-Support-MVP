import { Prisma, SubscriptionStatus } from "@prisma/client";
import Stripe from "stripe";

import { jsonOk, withRouteHandler } from "@/lib/errors";
import { env } from "@/lib/env";
import { enqueueJob } from "@/lib/queue";
import { queueNames } from "@/lib/queue-jobs";
import { prisma } from "@/lib/prisma";
import { syncStripeSubscriptionFromWebhook } from "@/lib/services/billing";
import { getStripeClient } from "@/lib/stripe";

function mapStripeSubscriptionStatus(status: Stripe.Subscription.Status): SubscriptionStatus {
  switch (status) {
    case "active":
      return SubscriptionStatus.ACTIVE;
    case "trialing":
      return SubscriptionStatus.TRIALING;
    case "past_due":
      return SubscriptionStatus.PAST_DUE;
    case "canceled":
      return SubscriptionStatus.CANCELED;
    default:
      return SubscriptionStatus.INCOMPLETE;
  }
}

function getPlanKeyFromStripePrice(priceId: string | null | undefined) {
  if (!priceId) {
    return null;
  }

  if (priceId === env.STRIPE_STARTER_PRICE_ID) {
    return "starter";
  }

  if (priceId === env.STRIPE_GROWTH_PRICE_ID) {
    return "growth";
  }

  if (priceId === env.STRIPE_PRO_PRICE_ID) {
    return "pro";
  }

  return null;
}

export async function POST(request: Request) {
  return withRouteHandler(async () => {
    const stripe = getStripeClient();
    const body = await request.text();

    if (!stripe || !env.STRIPE_WEBHOOK_SECRET) {
      return jsonOk({ received: true, demo: true });
    }

    const signature = request.headers.get("stripe-signature");

    if (!signature) {
      throw new Error("Missing Stripe signature");
    }

    let event: Stripe.Event;

    try {
      event = stripe.webhooks.constructEvent(body, signature, env.STRIPE_WEBHOOK_SECRET);
    } catch (error) {
      await enqueueJob(
        queueNames.webhookRetries,
        "stripe-webhook-retry",
        {
          provider: "stripe",
          eventId: `invalid-${Date.now()}`,
          payload: {
            body
          }
        },
        `webhook-retry:${Date.now()}`
      );
      throw error;
    }

    const existingAudit = await prisma.auditLog.findUnique({
      where: {
        externalId: event.id
      }
    });

    if (existingAudit) {
      return jsonOk({ received: true, duplicate: true });
    }

    let auditOrganizationId: string | null = null;

    if (event.type === "checkout.session.completed") {
      const session = event.data.object as Stripe.Checkout.Session;
      const subscriptionId = typeof session.subscription === "string" ? session.subscription : session.subscription?.id;
      const organizationId = session.metadata?.organizationId ?? null;
      const planKey = session.metadata?.planKey ?? null;
      auditOrganizationId = organizationId;

      if (subscriptionId) {
        await syncStripeSubscriptionFromWebhook({
          organizationId,
          stripeCustomerId: typeof session.customer === "string" ? session.customer : session.customer?.id,
          stripeSubscriptionId: subscriptionId,
          checkoutSessionId: session.id,
          planKey,
          status: SubscriptionStatus.ACTIVE,
          cancelAtPeriodEnd: false
        });
      }
    }

    if (event.type === "customer.subscription.updated" || event.type === "customer.subscription.created") {
      const subscription = event.data.object as Stripe.Subscription;
      const planKey = getPlanKeyFromStripePrice(subscription.items.data[0]?.price.id);
      const stripeCustomerId = typeof subscription.customer === "string" ? subscription.customer : subscription.customer.id;
      const organization = await prisma.organization.findFirst({
        where: {
          stripeCustomerId
        },
        select: {
          id: true
        }
      });
      auditOrganizationId = organization?.id ?? null;

      await syncStripeSubscriptionFromWebhook({
        stripeCustomerId,
        stripeSubscriptionId: subscription.id,
        planKey,
        status: mapStripeSubscriptionStatus(subscription.status),
        currentPeriodStart: new Date(subscription.current_period_start * 1000),
        currentPeriodEnd: new Date(subscription.current_period_end * 1000),
        cancelAtPeriodEnd: subscription.cancel_at_period_end
      });
    }

    if (event.type === "customer.subscription.deleted") {
      const subscription = event.data.object as Stripe.Subscription;
      const planKey = getPlanKeyFromStripePrice(subscription.items.data[0]?.price.id);
      const stripeCustomerId = typeof subscription.customer === "string" ? subscription.customer : subscription.customer.id;
      const organization = await prisma.organization.findFirst({
        where: {
          stripeCustomerId
        },
        select: {
          id: true
        }
      });
      auditOrganizationId = organization?.id ?? null;

      await syncStripeSubscriptionFromWebhook({
        stripeCustomerId,
        stripeSubscriptionId: subscription.id,
        planKey,
        status: SubscriptionStatus.CANCELED
      });
    }

    if (event.type === "invoice.payment_failed") {
      const invoice = event.data.object as Stripe.Invoice;
      const subscriptionId = typeof invoice.subscription === "string" ? invoice.subscription : invoice.subscription?.id;
      const stripeCustomerId = typeof invoice.customer === "string" ? invoice.customer : invoice.customer?.id;
      const organization = stripeCustomerId ? await prisma.organization.findFirst({
        where: {
          stripeCustomerId
        },
        select: {
          id: true
        }
      }) : null;
      auditOrganizationId = organization?.id ?? null;

      if (subscriptionId) {
        await syncStripeSubscriptionFromWebhook({
          stripeCustomerId,
          stripeSubscriptionId: subscriptionId,
          status: SubscriptionStatus.PAST_DUE
        });
      }
    }

    if (auditOrganizationId) {
      await prisma.auditLog.create({
        data: {
          organizationId: auditOrganizationId,
          externalId: event.id,
          action: "stripe.webhook.processed",
          entityType: "stripe_event",
          entityId: event.id,
          payload: {
            type: event.type
          }
        }
      }).catch(async (error) => {
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
          return;
        }

        throw error;
      });
    }

    return jsonOk({ received: true });
  }, { route: "stripe-webhook" });
}
