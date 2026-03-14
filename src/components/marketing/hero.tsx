"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, Bot, MessageSquareText, ShieldCheck, Sparkles } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

const features = [
  {
    icon: Bot,
    title: "RAG grounded on your store knowledge",
    description: "Ingest policies, product FAQs, and help center pages into an answer layer built for Shopify support."
  },
  {
    icon: MessageSquareText,
    title: "Fast AI replies with clear handoff",
    description: "Resolve repetitive tickets instantly and mark edge cases for human review with a needs_human fallback."
  },
  {
    icon: ShieldCheck,
    title: "Tenant-safe foundations",
    description: "Scoped organizations, audit-ready records, and a clean path to inbox, billing, and analytics."
  }
];

export function Hero() {
  return (
    <section className="relative overflow-hidden px-6 pb-24 pt-16 lg:px-8 lg:pt-24">
      <div className="absolute inset-x-0 top-0 -z-10 h-[28rem] bg-[radial-gradient(circle_at_top,rgba(56,189,248,0.20),transparent_55%),radial-gradient(circle_at_20%_30%,rgba(34,197,94,0.16),transparent_30%),linear-gradient(180deg,#ffffff,rgba(248,250,252,0.95))]" />
      <div className="mx-auto grid max-w-7xl gap-12 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
        <motion.div
          animate={{ opacity: 1, y: 0 }}
          initial={{ opacity: 0, y: 24 }}
          transition={{ duration: 0.5, ease: "easeOut" }}
          className="max-w-2xl"
        >
          <Badge>Built for Shopify support teams</Badge>
          <h1 className="mt-6 text-5xl font-semibold tracking-tight text-slate-950 sm:text-6xl">
            AI support agent for Shopify stores that feels like your best operator.
          </h1>
          <p className="mt-6 text-lg leading-8 text-slate-600 sm:text-xl">
            Supportbase learns your policies, drafts trusted customer replies, and escalates the right conversations before they become churn.
          </p>
          <div className="mt-8 flex flex-col gap-4 sm:flex-row">
            <Button asChild size="lg">
              <Link href="/early-access">
                Join early access
                <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
            <Button asChild size="lg" variant="secondary">
              <Link href="/pricing">See pricing</Link>
            </Button>
          </div>
          <div className="mt-10 grid gap-4 sm:grid-cols-3">
            {["48% fewer repetitive tickets", "2-minute setup for demo data", "Multi-tenant from day one"].map((stat) => (
              <div key={stat} className="rounded-3xl border border-slate-200/70 bg-white/70 px-4 py-4 text-sm font-medium text-slate-700 shadow-sm backdrop-blur">
                {stat}
              </div>
            ))}
          </div>
        </motion.div>

        <motion.div
          animate={{ opacity: 1, scale: 1 }}
          initial={{ opacity: 0, scale: 0.96 }}
          transition={{ duration: 0.55, ease: "easeOut", delay: 0.1 }}
        >
          <Card className="relative overflow-hidden border-slate-200/80 bg-slate-950 text-white">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(56,189,248,0.32),transparent_28%),radial-gradient(circle_at_bottom_left,rgba(34,197,94,0.22),transparent_32%)]" />
            <CardContent className="relative space-y-5 p-8">
              <div className="flex items-center gap-3 text-sm text-slate-300">
                <Sparkles className="h-4 w-4 text-sky-300" />
                Live AI support workflow preview
              </div>
              <div className="rounded-[1.75rem] border border-white/10 bg-white/10 p-5 backdrop-blur">
                <div className="text-sm text-slate-300">Customer asks</div>
                <p className="mt-2 text-base font-medium text-white">“Where is my order and can I change the delivery address?”</p>
              </div>
              <div className="rounded-[1.75rem] border border-sky-400/20 bg-sky-400/10 p-5 backdrop-blur">
                <div className="text-sm text-sky-100">Supportbase drafts</div>
                <p className="mt-2 text-base text-sky-50">
                  “Your order is in transit and expected Tuesday. Because the package has already left the warehouse, we’ll route this to a human teammate to confirm
                  address change options.”
                </p>
              </div>
              <div className="grid gap-3">
                {features.map((feature) => (
                  <div key={feature.title} className="flex gap-4 rounded-[1.5rem] border border-white/10 bg-white/5 p-4">
                    <feature.icon className="mt-0.5 h-5 w-5 text-sky-300" />
                    <div>
                      <p className="font-medium text-white">{feature.title}</p>
                      <p className="mt-1 text-sm leading-6 text-slate-300">{feature.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </section>
  );
}
