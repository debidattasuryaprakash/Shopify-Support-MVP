import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, Layers3, MessageCircleReply, Store } from "lucide-react";

import { Hero } from "@/components/marketing/hero";
import { PricingCards } from "@/components/marketing/pricing-cards";
import { SectionHeading } from "@/components/marketing/section-heading";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { isWaitlistOnlyMode } from "@/lib/launch-mode";

const pillars = [
  {
    icon: Store,
    title: "Shopify-native context",
    description: "Storefront questions, policy nuance, and catalog changes are modeled as first-class product data instead of generic ticket metadata."
  },
  {
    icon: Layers3,
    title: "MVP architecture that scales",
    description: "Prisma, Redis, and modular app surfaces give us a clean runway for inbox, ingestion jobs, and billing without overbuilding pass one."
  },
  {
    icon: MessageCircleReply,
    title: "Human handoff built in",
    description: "The product is designed around resolving what AI should handle and clearly flagging what it should not."
  }
];

export default function HomePage() {
  if (isWaitlistOnlyMode()) {
    redirect("/early-access");
  }

  return (
    <>
      <Hero />

      <section className="px-6 py-20 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <SectionHeading
            eyebrow="Why Shopify-first wins"
            title="Purpose-built support ops for modern commerce teams"
            description="This MVP is focused on the workflows Shopify brands actually need: repetitive order inquiries, policy questions, and trusted escalation."
          />
          <div className="mt-12 grid gap-6 lg:grid-cols-3">
            {pillars.map((pillar) => (
              <Card key={pillar.title}>
                <CardHeader>
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-sky-50 text-sky-700">
                    <pillar.icon className="h-5 w-5" />
                  </div>
                  <CardTitle>{pillar.title}</CardTitle>
                  <CardDescription>{pillar.description}</CardDescription>
                </CardHeader>
              </Card>
            ))}
          </div>
        </div>
      </section>

      <section className="px-6 py-20 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <SectionHeading
            eyebrow="Launch pricing"
            title="Simple plans for an early-stage product rollout"
            description="The first cohort is focused on fast onboarding, measurable ticket deflection, and close product feedback loops."
          />
          <div className="mt-12">
            <PricingCards />
          </div>
        </div>
      </section>

      <section className="px-6 pb-24 lg:px-8">
        <div className="mx-auto max-w-6xl">
          <Card className="overflow-hidden bg-slate-950 text-white">
            <CardContent className="flex flex-col gap-8 p-8 lg:flex-row lg:items-center lg:justify-between lg:p-12">
              <div className="max-w-2xl">
                <p className="text-sm uppercase tracking-[0.24em] text-sky-300">Early access</p>
                <h2 className="mt-4 text-4xl font-semibold tracking-tight">Bring your Shopify support queue into the first cohort.</h2>
                <p className="mt-4 text-lg text-slate-300">
                  We’re looking for brands with enough ticket volume to prove where AI should resolve, where it should assist, and where humans should step in.
                </p>
              </div>
              <Button asChild size="lg" variant="secondary">
                <Link href="/early-access">
                  Apply now
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
            </CardContent>
          </Card>
        </div>
      </section>
    </>
  );
}
