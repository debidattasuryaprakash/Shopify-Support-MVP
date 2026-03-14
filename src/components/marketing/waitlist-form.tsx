"use client";

import type { FormEvent } from "react";
import { useState, useTransition } from "react";
import { motion } from "framer-motion";

import type { EarlyAccessLeadInput } from "@/lib/validators/early-access";
import { earlyAccessLeadSchema } from "@/lib/validators/early-access";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

const initialState: EarlyAccessLeadInput = {
  name: "",
  email: "",
  storeUrl: "",
  estimatedMonthlyVolume: 300,
  biggestSupportIssue: ""
};

type SubmissionState =
  | { status: "idle"; message?: string }
  | { status: "success"; message: string }
  | { status: "error"; message: string };

export function WaitlistForm() {
  const [formData, setFormData] = useState<EarlyAccessLeadInput>(initialState);
  const [submission, setSubmission] = useState<SubmissionState>({ status: "idle" });
  const [isPending, startTransition] = useTransition();

  const updateField = <K extends keyof EarlyAccessLeadInput>(key: K, value: EarlyAccessLeadInput[K]) => {
    setFormData((current) => ({ ...current, [key]: value }));
  };

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const parsed = earlyAccessLeadSchema.safeParse(formData);

    if (!parsed.success) {
      const message = parsed.error.issues[0]?.message ?? "Please review your answers and try again.";
      setSubmission({ status: "error", message });
      return;
    }

    startTransition(async () => {
      setSubmission({ status: "idle" });

      const response = await fetch("/api/early-access", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data)
      });

      const payload = (await response.json()) as { message?: string };

      if (!response.ok) {
        setSubmission({ status: "error", message: payload.message ?? "Unable to join early access right now." });
        return;
      }

      setSubmission({
        status: "success",
        message: payload.message ?? "You’re on the list. We’ll reach out with your onboarding window."
      });
      setFormData(initialState);
    });
  };

  return (
    <motion.div
      animate={{ opacity: 1, y: 0 }}
      initial={{ opacity: 0, y: 16 }}
      transition={{ duration: 0.45, ease: "easeOut" }}
    >
      <Card className="mx-auto w-full max-w-3xl">
        <CardHeader>
          <CardTitle className="text-3xl">Join the early-access cohort</CardTitle>
          <CardDescription>
            Tell us about your Shopify support volume and we’ll prioritize stores where repetitive tickets are blocking growth.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form className="grid gap-5 md:grid-cols-2" onSubmit={onSubmit}>
            <div className="space-y-2">
              <Label htmlFor="name">Name</Label>
              <Input id="name" placeholder="Taylor Morgan" value={formData.name} onChange={(event) => updateField("name", event.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input id="email" placeholder="support@yourstore.com" type="email" value={formData.email} onChange={(event) => updateField("email", event.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="storeUrl">Store URL</Label>
              <Input
                id="storeUrl"
                placeholder="https://yourstore.com"
                value={formData.storeUrl}
                onChange={(event) => updateField("storeUrl", event.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="estimatedMonthlyVolume">Estimated monthly support volume</Label>
              <Input
                id="estimatedMonthlyVolume"
                min={1}
                type="number"
                value={formData.estimatedMonthlyVolume}
                onChange={(event) => updateField("estimatedMonthlyVolume", Number(event.target.value))}
              />
            </div>
            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="biggestSupportIssue">Biggest support issue</Label>
              <Textarea
                id="biggestSupportIssue"
                placeholder="We spend too much time on order tracking, return policy clarifications, and customers asking the same product-fit questions."
                value={formData.biggestSupportIssue}
                onChange={(event) => updateField("biggestSupportIssue", event.target.value)}
              />
            </div>
            <div className="md:col-span-2">
              <Button className="w-full sm:w-auto" disabled={isPending} size="lg" type="submit">
                {isPending ? "Submitting..." : "Request early access"}
              </Button>
            </div>
            {submission.message ? (
              <p className={submission.status === "success" ? "md:col-span-2 text-sm text-emerald-600" : "md:col-span-2 text-sm text-rose-600"}>
                {submission.message}
              </p>
            ) : null}
          </form>
        </CardContent>
      </Card>
    </motion.div>
  );
}
