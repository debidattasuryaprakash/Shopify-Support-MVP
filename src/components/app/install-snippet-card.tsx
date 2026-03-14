"use client";

import { Copy } from "lucide-react";

import { useToast } from "@/components/providers/toast-provider";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export function InstallSnippetCard({ snippet }: { snippet: string }) {
  const { showToast } = useToast();

  return (
    <Card>
      <CardHeader>
        <CardTitle>Install snippet</CardTitle>
      </CardHeader>
      <CardContent>
        <pre className="overflow-x-auto rounded-[1.5rem] bg-slate-950 p-5 text-sm text-slate-100">{snippet}</pre>
        <Button
          className="mt-4"
          onClick={async () => {
            await navigator.clipboard.writeText(snippet);
            showToast({ title: "Snippet copied", description: "Paste it before the closing body tag in Shopify.", variant: "success" });
          }}
          variant="secondary"
        >
          <Copy className="mr-2 h-4 w-4" />
          Copy snippet
        </Button>
      </CardContent>
    </Card>
  );
}
