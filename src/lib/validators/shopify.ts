import { z } from "zod";

export const shopifyConnectSchema = z.object({
  shopDomain: z.string().min(3).regex(/^[a-z0-9][a-z0-9-]*\.myshopify\.com$/i, "Use a valid .myshopify.com domain."),
  accessToken: z.string().min(8).optional(),
  provider: z.enum(["mock", "shopify"]).default("mock")
});

export const shopifyTestOrderLookupSchema = z.object({
  orderName: z.string().min(2),
  email: z.string().email().optional()
});
