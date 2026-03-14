"use client";

import { useState, useTransition } from "react";

import { useToast } from "@/components/providers/toast-provider";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";

export function TeamInviteCard({ seatLimit, seatsUsed }: { seatLimit: number; seatsUsed: number }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("AGENT");
  const [isPending, startTransition] = useTransition();
  const { showToast } = useToast();

  return (
    <Card>
      <CardHeader>
        <CardTitle>Invite teammate</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-sm text-slate-500">
          Seats used: {seatsUsed} / {seatLimit}
        </p>
        <div className="grid gap-4 md:grid-cols-[1fr_1fr_180px_auto]">
        <div className="space-y-2">
          <Label htmlFor="invite-name">Name</Label>
          <Input id="invite-name" value={name} onChange={(event) => setName(event.target.value)} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="invite-email">Email</Label>
          <Input id="invite-email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="invite-role">Role</Label>
          <Select id="invite-role" value={role} onChange={(event) => setRole(event.target.value)}>
            <option value="ADMIN">Admin</option>
            <option value="AGENT">Agent</option>
            <option value="VIEWER">Viewer</option>
          </Select>
        </div>
        <div className="flex items-end">
          <Button
            className="w-full"
            disabled={isPending || seatsUsed >= seatLimit}
            onClick={() =>
              startTransition(async () => {
                const response = await fetch("/api/team/invite", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ name, email, role })
                });

                if (!response.ok) {
                  showToast({ title: "Invite failed", description: "Please try again.", variant: "error" });
                  return;
                }

                showToast({ title: "Invite saved", description: "The teammate has been added to the workspace.", variant: "success" });
                window.location.reload();
              })
            }
          >
            Invite
          </Button>
        </div>
        </div>
        {seatsUsed >= seatLimit ? <p className="text-sm text-amber-600">Team seat limit reached for the current plan. Upgrade to invite more teammates.</p> : null}
      </CardContent>
    </Card>
  );
}
