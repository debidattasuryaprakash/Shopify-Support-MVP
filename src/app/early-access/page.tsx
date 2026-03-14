import { Clock3, DatabaseZap, Store } from "lucide-react";

import { WaitlistForm } from "@/components/marketing/waitlist-form";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";

const highlights = [
  {
    icon: Store,
    title: "Shopify-first onboarding",
    description: "We’re prioritizing stores with clear policy docs, recurring order questions, and a real need for faster response coverage."
  },
  {
    icon: DatabaseZap,
    title: "Feedback loop with the product team",
    description: "Early users help shape knowledge ingestion, response quality, and inbox workflows as the MVP expands."
  },
  {
    icon: Clock3,
    title: "Fast local dev setup",
    description: "This foundation already includes Postgres, Redis, Prisma, and the scaffolding for later AI, billing, and queue work."
  }
];

export default function EarlyAccessPage() {
  return (
    <section className="px-6 py-16 lg:px-8 lg:py-20">
      <div className="mx-auto max-w-7xl">
        <div className="mx-auto max-w-3xl text-center">
          <Badge className="mx-auto">Early access</Badge>
          <h1 className="mt-6 text-5xl font-semibold tracking-tight text-slate-950">Bring your store into the first Supportbase cohort.</h1>
          <p className="mt-5 text-lg leading-8 text-slate-600">
            Share your support volume, store URL, and biggest workflow pain. We’ll use that to prioritize onboarding as the backend product comes online.
          </p>
        </div>

        <div className="mt-14 grid gap-6 lg:grid-cols-[0.85fr_1.15fr]">
          <div className="space-y-6">
            {highlights.map((item) => (
              <Card key={item.title}>
                <CardContent className="p-6">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-sky-50 text-sky-700">
                    <item.icon className="h-5 w-5" />
                  </div>
                  <h2 className="mt-4 text-2xl font-semibold text-slate-950">{item.title}</h2>
                  <p className="mt-3 text-sm leading-7 text-slate-600">{item.description}</p>
                </CardContent>
              </Card>
            ))}
          </div>

          <WaitlistForm />
        </div>
      </div>
    </section>
  );
}
