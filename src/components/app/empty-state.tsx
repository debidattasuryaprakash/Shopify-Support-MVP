import Link from "next/link";
import type { Route } from "next";
import { Inbox } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export function EmptyState({
  title,
  description,
  ctaHref,
  ctaLabel
}: {
  title: string;
  description: string;
  ctaHref?: string;
  ctaLabel?: string;
}) {
  return (
    <Card>
      <CardContent className="flex flex-col items-center justify-center px-6 py-14 text-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-3xl bg-sky-50 text-sky-700">
          <Inbox className="h-6 w-6" />
        </div>
        <h3 className="mt-5 text-2xl font-semibold text-slate-950">{title}</h3>
        <p className="mt-3 max-w-md text-sm leading-7 text-slate-600">{description}</p>
        {ctaHref && ctaLabel ? (
          <Button asChild className="mt-6">
            <Link href={ctaHref as Route}>{ctaLabel}</Link>
          </Button>
        ) : null}
      </CardContent>
    </Card>
  );
}
