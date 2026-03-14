"use client";

import { useState, useTransition } from "react";

import { useToast } from "@/components/providers/toast-provider";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export function SettingsForm({
  initial
}: {
  initial: {
    supportEmail: string | null;
    supportBrandName: string | null;
    defaultHandoffMessage: string | null;
    widgetPrimaryColor: string | null;
    widgetWelcomeText: string | null;
    aiEscalationThreshold: number;
  };
}) {
  const [form, setForm] = useState({
    supportEmail: initial.supportEmail ?? "",
    supportBrandName: initial.supportBrandName ?? "",
    defaultHandoffMessage: initial.defaultHandoffMessage ?? "",
    widgetPrimaryColor: initial.widgetPrimaryColor ?? "#1D4ED8",
    widgetWelcomeText: initial.widgetWelcomeText ?? "",
    aiEscalationThreshold: initial.aiEscalationThreshold
  });
  const [isPending, startTransition] = useTransition();
  const { showToast } = useToast();

  return (
    <Card>
      <CardHeader>
        <CardTitle>Workspace settings</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="supportEmail">Support email</Label>
            <Input id="supportEmail" value={form.supportEmail} onChange={(event) => setForm((current) => ({ ...current, supportEmail: event.target.value }))} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="supportBrandName">Support brand name</Label>
            <Input id="supportBrandName" value={form.supportBrandName} onChange={(event) => setForm((current) => ({ ...current, supportBrandName: event.target.value }))} />
          </div>
        </div>
        <div className="space-y-2">
          <Label htmlFor="widgetWelcomeText">Widget welcome text</Label>
          <Input id="widgetWelcomeText" value={form.widgetWelcomeText} onChange={(event) => setForm((current) => ({ ...current, widgetWelcomeText: event.target.value }))} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="defaultHandoffMessage">Default handoff message</Label>
          <Textarea id="defaultHandoffMessage" value={form.defaultHandoffMessage} onChange={(event) => setForm((current) => ({ ...current, defaultHandoffMessage: event.target.value }))} />
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="widgetPrimaryColor">Widget primary color</Label>
            <Input id="widgetPrimaryColor" value={form.widgetPrimaryColor} onChange={(event) => setForm((current) => ({ ...current, widgetPrimaryColor: event.target.value }))} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="aiEscalationThreshold">AI escalation threshold</Label>
            <Input
              id="aiEscalationThreshold"
              max={1}
              min={0}
              step={0.01}
              type="number"
              value={form.aiEscalationThreshold}
              onChange={(event) => setForm((current) => ({ ...current, aiEscalationThreshold: Number(event.target.value) }))}
            />
          </div>
        </div>
        <Button
          disabled={isPending}
          onClick={() =>
            startTransition(async () => {
              const response = await fetch("/api/settings", {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(form)
              });

              if (!response.ok) {
                showToast({ title: "Settings update failed", description: "Please try again.", variant: "error" });
                return;
              }

              showToast({ title: "Settings saved", description: "Workspace defaults have been updated.", variant: "success" });
            })
          }
        >
          {isPending ? "Saving..." : "Save changes"}
        </Button>
      </CardContent>
    </Card>
  );
}
