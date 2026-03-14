"use client";

import Link from "next/link";
import { useState, useTransition } from "react";

import { useToast } from "@/components/providers/toast-provider";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function SignupForm() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [organizationName, setOrganizationName] = useState("");
  const [password, setPassword] = useState("");
  const [isPending, startTransition] = useTransition();
  const { showToast } = useToast();

  return (
    <Card className="mx-auto w-full max-w-xl">
      <CardHeader className="space-y-3">
        <CardTitle className="text-3xl">Create your Supportbase workspace</CardTitle>
        <CardDescription>Start with one Shopify brand, then expand into inbox, AI automation, and handoff flows.</CardDescription>
      </CardHeader>
      <CardContent>
        <form
          className="space-y-5"
          onSubmit={(event) => {
            event.preventDefault();
            startTransition(async () => {
              const response = await fetch("/api/auth/signup", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ name, email, organizationName, password })
              });

              if (!response.ok) {
                showToast({ title: "Signup failed", description: "Please review your details and try again.", variant: "error" });
                return;
              }

              showToast({ title: "Workspace created", description: "Opening your dashboard.", variant: "success" });
              window.location.href = "/dashboard";
            });
          }}
        >
          <div className="space-y-2">
            <Label htmlFor="signup-name">Full name</Label>
            <Input id="signup-name" value={name} onChange={(event) => setName(event.target.value)} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="signup-email">Work email</Label>
            <Input id="signup-email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="signup-brand">Brand name</Label>
            <Input id="signup-brand" value={organizationName} onChange={(event) => setOrganizationName(event.target.value)} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="signup-password">Password</Label>
            <Input id="signup-password" type="password" value={password} onChange={(event) => setPassword(event.target.value)} />
          </div>
          <Button className="w-full" disabled={isPending} type="submit">
            {isPending ? "Creating..." : "Create workspace"}
          </Button>
        </form>
        <p className="mt-6 text-center text-sm text-slate-500">
          Already have an account?{" "}
          <Link className="font-medium text-slate-900" href="/login">
            Log in
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}
