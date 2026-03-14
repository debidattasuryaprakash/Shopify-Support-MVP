"use client";

import Link from "next/link";
import { useState, useTransition } from "react";

import { useToast } from "@/components/providers/toast-provider";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function LoginForm() {
  const [email, setEmail] = useState("founder@pilotthread.co");
  const [password, setPassword] = useState("DemoPass123!");
  const [isPending, startTransition] = useTransition();
  const { showToast } = useToast();

  return (
    <Card className="mx-auto w-full max-w-xl">
      <CardHeader className="space-y-3">
        <CardTitle className="text-3xl">Welcome back</CardTitle>
        <CardDescription>Sign in to open the inbox, analytics, widget installation, and store knowledge tools.</CardDescription>
      </CardHeader>
      <CardContent>
        <form
          className="space-y-5"
          onSubmit={(event) => {
            event.preventDefault();
            startTransition(async () => {
              const response = await fetch("/api/auth/login", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email, password })
              });

              if (!response.ok) {
                showToast({ title: "Login failed", description: "Please check your email and password.", variant: "error" });
                return;
              }

              showToast({ title: "Welcome back", description: "Opening your workspace.", variant: "success" });
              window.location.href = "/dashboard";
            });
          }}
        >
          <div className="space-y-2">
            <Label htmlFor="login-email">Work email</Label>
            <Input id="login-email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="login-password">Password</Label>
            <Input id="login-password" type="password" value={password} onChange={(event) => setPassword(event.target.value)} />
          </div>
          <Button className="w-full" disabled={isPending} type="submit">
            {isPending ? "Signing in..." : "Continue to workspace"}
          </Button>
        </form>
        <p className="mt-6 text-center text-sm text-slate-500">
          New to Supportbase?{" "}
          <Link className="font-medium text-slate-900" href="/signup">
            Create an account
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}
