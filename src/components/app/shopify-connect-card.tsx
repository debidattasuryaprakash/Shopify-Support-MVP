"use client";

import { useState, useTransition } from "react";

import { useToast } from "@/components/providers/toast-provider";
import { StatusBadge } from "@/components/app/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";

export function ShopifyConnectCard({
  connections,
  statusMessage
}: {
  connections: Array<{ id: string; shopDomain: string; status: "PENDING" | "PROCESSING" | "COMPLETED" | "FAILED"; provider: string }>;
  statusMessage?: {
    tone: "success" | "error";
    text: string;
  };
}) {
  const [shopDomain, setShopDomain] = useState("pilot-thread-co.myshopify.com");
  const [provider, setProvider] = useState("mock");
  const [orderName, setOrderName] = useState("#1001");
  const [lookupResult, setLookupResult] = useState<string>("");
  const [isPending, startTransition] = useTransition();
  const { showToast } = useToast();

  return (
    <div className="grid gap-6 xl:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle>Shopify connection</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {statusMessage ? (
            <div
              className={`rounded-2xl border px-4 py-3 text-sm ${
                statusMessage.tone === "success"
                  ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                  : "border-rose-200 bg-rose-50 text-rose-700"
              }`}
            >
              {statusMessage.text}
            </div>
          ) : null}
          <div className="space-y-2">
            <Label htmlFor="shopDomain">Shop domain</Label>
            <Input id="shopDomain" value={shopDomain} onChange={(event) => setShopDomain(event.target.value)} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="provider">Provider</Label>
            <Select id="provider" value={provider} onChange={(event) => setProvider(event.target.value)}>
              <option value="mock">Mock provider</option>
              <option value="shopify">Shopify OAuth</option>
            </Select>
          </div>
          <Button
            disabled={isPending}
            onClick={() =>
              startTransition(async () => {
                const endpoint = provider === "shopify" ? `/api/shopify/install?shopDomain=${encodeURIComponent(shopDomain)}` : "/api/shopify/connect";
                const response = await fetch(endpoint, provider === "shopify"
                  ? { method: "GET" }
                  : {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({ shopDomain, provider })
                    });

                if (!response.ok) {
                  showToast({ title: "Connection failed", description: "Please review your Shopify settings.", variant: "error" });
                  return;
                }

                if (provider === "shopify") {
                  const payload = (await response.json()) as { data: { url: string } };
                  window.location.href = payload.data.url;
                  return;
                }

                showToast({ title: "Store connected", description: "Shopify connection saved.", variant: "success" });
                window.location.reload();
              })
            }
          >
            {isPending ? "Connecting..." : provider === "shopify" ? "Start OAuth install" : "Connect store"}
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Test order lookup</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="orderName">Order name</Label>
            <Input id="orderName" value={orderName} onChange={(event) => setOrderName(event.target.value)} />
          </div>
          <Button
            disabled={isPending}
            onClick={() =>
              startTransition(async () => {
                const response = await fetch("/api/shopify/test-order-lookup", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ orderName })
                });

                if (!response.ok) {
                  showToast({ title: "Lookup failed", description: "Connect a store first, then try again.", variant: "error" });
                  return;
                }

                const payload = (await response.json()) as { data: { fulfillmentStatus: string; financialStatus: string } };
                setLookupResult(`Fulfillment: ${payload.data.fulfillmentStatus} • Financial: ${payload.data.financialStatus}`);
              })
            }
            variant="secondary"
          >
            Run lookup
          </Button>
          {lookupResult ? <p className="text-sm text-slate-600">{lookupResult}</p> : null}
        </CardContent>
      </Card>

      <Card className="xl:col-span-2">
        <CardHeader>
          <CardTitle>Current store connections</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {connections.map((connection) => (
            <div key={connection.id} className="flex items-center justify-between rounded-[1.5rem] border border-slate-200 px-4 py-4">
              <div>
                <p className="font-medium text-slate-950">{connection.shopDomain}</p>
                <p className="text-sm text-slate-500">{connection.provider}</p>
              </div>
              <StatusBadge status={connection.status} />
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
