import { NextResponse } from "next/server";

import { parseSearchParams } from "@/lib/http";
import { handleRouteError } from "@/lib/errors";
import { completeShopifyOAuthCallback } from "@/lib/services/shopify";
import { shopifyCallbackSchema } from "@/lib/validators/shopify";

export async function GET(request: Request) {
  try {
    const query = parseSearchParams(request, shopifyCallbackSchema);
    const redirectPath = await completeShopifyOAuthCallback(query);

    return NextResponse.redirect(new URL(redirectPath, request.url));
  } catch (error) {
    const response = handleRouteError(error, { route: "shopify-callback" });
    const body = await response.json();
    const message = body?.error?.code ? String(body.error.code) : "SHOPIFY_OAUTH_FAILED";

    return NextResponse.redirect(new URL(`/shopify?error=${encodeURIComponent(message)}`, request.url));
  }
}
