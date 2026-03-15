import { ShopifyConnectCard } from "@/components/app/shopify-connect-card";
import { getShopifyStatus } from "@/lib/services/shopify";

type ShopifyPageProps = {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
};

export default async function ShopifyPage({ searchParams }: ShopifyPageProps) {
  const connections = await getShopifyStatus();
  const resolvedSearchParams = searchParams ? await searchParams : {};
  const connected = typeof resolvedSearchParams.connected === "string" ? resolvedSearchParams.connected : undefined;
  const error = typeof resolvedSearchParams.error === "string" ? resolvedSearchParams.error : undefined;
  const statusMessage = connected
    ? {
        tone: "success" as const,
        text: connected === "shopify" ? "Shopify store connected successfully." : "Demo Shopify connection is ready."
      }
    : error
      ? {
          tone: "error" as const,
          text: `Shopify connection failed: ${error.replaceAll("_", " ").toLowerCase()}.`
        }
      : undefined;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-4xl font-semibold text-slate-950">Shopify</h1>
        <p className="mt-2 text-slate-600">Connect a store, validate scopes, and test the order lookup abstraction.</p>
      </div>
      <ShopifyConnectCard
        connections={connections.map((connection) => ({
          id: connection.id,
          shopDomain: connection.shopDomain,
          status: connection.status,
          provider: connection.provider
        }))}
        statusMessage={statusMessage}
      />
    </div>
  );
}
