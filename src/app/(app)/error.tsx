"use client";

import { useEffect } from "react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export default function AppError({
  error,
  reset
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="mx-auto flex min-h-[60vh] max-w-2xl items-center justify-center px-4">
      <Card className="w-full">
        <CardContent className="space-y-4 p-8 text-center">
          <h2 className="text-3xl font-semibold text-slate-950">Something went wrong</h2>
          <p className="text-sm leading-7 text-slate-600">
            The workspace hit an unexpected error while loading this page. Try again, and if it keeps happening, refresh the page after checking your local services.
          </p>
          <Button onClick={reset}>Try again</Button>
        </CardContent>
      </Card>
    </div>
  );
}
