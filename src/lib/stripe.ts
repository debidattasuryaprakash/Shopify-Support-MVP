import Stripe from "stripe";

import { env } from "@/lib/env";

export function getStripeClient() {
  if (!env.STRIPE_SECRET_KEY) {
    return null;
  }

  return new Stripe(env.STRIPE_SECRET_KEY, {
    apiVersion: "2025-02-24.acacia"
  });
}

export function getStripePriceId(planKey: "starter" | "growth" | "pro") {
  const map = {
    starter: env.STRIPE_STARTER_PRICE_ID,
    growth: env.STRIPE_GROWTH_PRICE_ID,
    pro: env.STRIPE_PRO_PRICE_ID
  };

  return map[planKey];
}
