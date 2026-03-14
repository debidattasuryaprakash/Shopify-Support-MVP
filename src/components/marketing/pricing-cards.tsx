import Link from "next/link";
import { Check } from "lucide-react";

import { siteConfig } from "@/config/site";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export function PricingCards() {
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {siteConfig.pricing.map((tier, index) => (
        <Card key={tier.name} className={index === 1 ? "border-slate-900 bg-slate-950 text-white" : ""}>
          <CardHeader>
            <CardTitle className={index === 1 ? "text-white" : ""}>{tier.name}</CardTitle>
            <CardDescription className={index === 1 ? "text-slate-300" : ""}>{tier.description}</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="mb-6 flex items-end gap-2">
              <span className={`text-4xl font-semibold ${index === 1 ? "text-white" : "text-slate-950"}`}>{tier.price}</span>
              <span className={index === 1 ? "text-slate-400" : "text-slate-500"}>/month</span>
            </div>
            <div className="space-y-3">
              {tier.features.map((feature) => (
                <div key={feature} className="flex items-center gap-3 text-sm">
                  <Check className={`h-4 w-4 ${index === 1 ? "text-sky-300" : "text-sky-600"}`} />
                  <span className={index === 1 ? "text-slate-200" : "text-slate-600"}>{feature}</span>
                </div>
              ))}
            </div>
            <Button asChild className="mt-8 w-full" variant={index === 1 ? "secondary" : "default"}>
              <Link href="/early-access">{tier.cta}</Link>
            </Button>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
