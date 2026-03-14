import Link from "next/link";
import type { Route } from "next";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type AuthCardProps = {
  title: string;
  description: string;
  ctaLabel: string;
  footerLabel: string;
  footerHref: Route;
  footerText: string;
  fields: Array<{
    id: string;
    label: string;
    type?: string;
    placeholder: string;
  }>;
};

export function AuthCard({ title, description, ctaLabel, footerLabel, footerHref, footerText, fields }: AuthCardProps) {
  return (
    <Card className="mx-auto w-full max-w-xl">
      <CardHeader className="space-y-3">
        <CardTitle className="text-3xl">{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        <form className="space-y-5">
          {fields.map((field) => (
            <div key={field.id} className="space-y-2">
              <Label htmlFor={field.id}>{field.label}</Label>
              <Input id={field.id} placeholder={field.placeholder} type={field.type ?? "text"} />
            </div>
          ))}
          <Button className="w-full" type="submit">
            {ctaLabel}
          </Button>
        </form>
        <p className="mt-6 text-center text-sm text-slate-500">
          {footerText}{" "}
          <Link className="font-medium text-slate-900" href={footerHref}>
            {footerLabel}
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}
