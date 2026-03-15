"use client";

import { useTransition } from "react";

import { useToast } from "@/components/providers/toast-provider";
import { Button } from "@/components/ui/button";
import { planCatalog } from "@/config/plans";

export function BillingActions({ currentPlanKey }: { currentPlanKey: string }) {
  const [isPending, startTransition] = useTransition();
  const { showToast } = useToast();

  const openBillingFlow = (endpoint: string, body?: Record<string, unknown>) => {
    startTransition(async () => {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: body ? JSON.stringify(body) : undefined
      });

      if (!response.ok) {
        const payload = (await response.json().catch(() => null)) as { error?: { message?: string } } | null;
        showToast({ title: "Billing action failed", description: payload?.error?.message ?? "Please try again.", variant: "error" });
        return;
      }

      const payload = (await response.json()) as { data: { url: string } };
      window.location.href = payload.data.url;
    });
  };

  return (
    <div className="flex flex-wrap gap-3">
      {(Object.keys(planCatalog) as Array<keyof typeof planCatalog>).map((planKey) => (
        <Button
          key={planKey}
          disabled={isPending}
          onClick={() => openBillingFlow("/api/billing/checkout", { planKey })}
          size="sm"
          variant={planKey === currentPlanKey ? "secondary" : "default"}
        >
          Choose {planCatalog[planKey].name}
        </Button>
      ))}
      <Button disabled={isPending} onClick={() => openBillingFlow("/api/billing/portal")} size="sm" variant="outline">
        Billing portal
      </Button>
    </div>
  );
}
