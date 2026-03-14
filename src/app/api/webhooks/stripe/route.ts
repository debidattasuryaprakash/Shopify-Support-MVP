import { SubscriptionStatus } from "@prisma/client";
import Stripe from "stripe";

import { jsonOk, withRouteHandler } from "@/lib/errors";
import { env } from "@/lib/env";
import { enqueueJob } from "@/lib/queue";
import { queueNames } from "@/lib/queue-jobs";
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

    if (event.type === "checkout.session.completed") {
      const session = event.data.object as Stripe.Checkout.Session;
      const subscriptionId = typeof session.subscription === "string" ? session.subscription : session.subscription?.id;
      const organizationId = session.metadata?.organizationId ?? null;
      const planKey = session.metadata?.planKey ?? null;

      if (subscriptionId) {
        await syncStripeSubscriptionFromWebhook({
          organizationId,
          stripeCustomerId: typeof session.customer === "string" ? session.customer : session.customer?.id,
          stripeSubscriptionId: subscriptionId,
          checkoutSessionId: session.id,
          planKey,
          status: SubscriptionStatus.ACTIVE
        });
      }
    }

    if (event.type === "customer.subscription.updated" || event.type === "customer.subscription.created") {
      const subscription = event.data.object as Stripe.Subscription;
      await syncStripeSubscriptionFromWebhook({
        stripeCustomerId: typeof subscription.customer === "string" ? subscription.customer : subscription.customer.id,
        stripeSubscriptionId: subscription.id,
        status: mapStripeSubscriptionStatus(subscription.status),
        currentPeriodStart: new Date(subscription.current_period_start * 1000),
        currentPeriodEnd: new Date(subscription.current_period_end * 1000)
      });
    }

    if (event.type === "customer.subscription.deleted") {
      const subscription = event.data.object as Stripe.Subscription;
      await syncStripeSubscriptionFromWebhook({
        stripeCustomerId: typeof subscription.customer === "string" ? subscription.customer : subscription.customer.id,
        stripeSubscriptionId: subscription.id,
        status: SubscriptionStatus.CANCELED
      });
    }

    return jsonOk({ received: true });
  }, { route: "stripe-webhook" });
}
