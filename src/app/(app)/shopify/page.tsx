import { ShopifyConnectCard } from "@/components/app/shopify-connect-card";
import { getShopifyStatus } from "@/lib/services/shopify";

export default async function ShopifyPage() {
  const connections = await getShopifyStatus();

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
      />
    </div>
  );
}
