"use client";

import { useRef, useState, useTransition } from "react";

import { useToast } from "@/components/providers/toast-provider";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

export function SourceUploadForm() {
  const [type, setType] = useState("faq");
  const [title, setTitle] = useState("");
  const [sourceUrl, setSourceUrl] = useState("");
  const [rawContent, setRawContent] = useState("");
  const [fileName, setFileName] = useState("");
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isPending, startTransition] = useTransition();
  const { showToast } = useToast();

  const acceptsFileUpload = type === "pdf" || type === "txt";

  return (
    <Card>
      <CardHeader>
        <CardTitle>Add knowledge source</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="source-title">Title</Label>
          <Input id="source-title" value={title} onChange={(event) => setTitle(event.target.value)} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="source-type">Source type</Label>
          <Select id="source-type" value={type} onChange={(event) => setType(event.target.value)}>
            <option value="faq">FAQ</option>
            <option value="text">Text</option>
            <option value="pdf">PDF</option>
            <option value="txt">TXT</option>
            <option value="url">URL</option>
          </Select>
        </div>
        {type === "url" ? (
          <div className="space-y-2">
            <Label htmlFor="source-url">URL</Label>
            <Input id="source-url" placeholder="https://yourstore.com/shipping-policy" value={sourceUrl} onChange={(event) => setSourceUrl(event.target.value)} />
          </div>
        ) : acceptsFileUpload ? (
          <div className="space-y-2">
            <Label htmlFor="source-file">{type === "pdf" ? "PDF file" : "Text file"}</Label>
            <Input
              ref={fileInputRef}
              id="source-file"
              type="file"
              accept={type === "pdf" ? "application/pdf" : ".txt,text/plain"}
              onChange={(event) => setFileName(event.target.files?.[0]?.name ?? "")}
            />
            {fileName ? <p className="text-sm text-slate-500">{fileName}</p> : null}
          </div>
        ) : (
          <div className="space-y-2">
            <Label htmlFor="source-content">Content</Label>
            <Textarea id="source-content" placeholder="Paste your support content here..." value={rawContent} onChange={(event) => setRawContent(event.target.value)} />
          </div>
        )}
        <Button
          disabled={isPending}
          onClick={() =>
            startTransition(async () => {
              const requestInit = acceptsFileUpload
                ? await (async () => {
                    const formData = new FormData();
                    formData.set("title", title);
                    formData.set("type", type);

                    const file = fileInputRef.current?.files?.[0];

                    if (file) {
                      formData.set("file", file);
                    }

                    return {
                      method: "POST",
                      body: formData
                    } satisfies RequestInit;
                  })()
                : {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                      title,
                      type,
                      sourceUrl: type === "url" ? sourceUrl : undefined,
                      rawContent: type === "url" ? undefined : rawContent
                    })
                  } satisfies RequestInit;

              const response = await fetch("/api/kb/sources", requestInit);

              if (!response.ok) {
                showToast({ title: "Source creation failed", description: "Please review the form and try again.", variant: "error" });
                return;
              }

              const payload = (await response.json()) as { data: { id: string } };

              await fetch(`/api/kb/sources/${payload.data.id}/process`, { method: "POST" });
              showToast({ title: "Source added", description: "The knowledge source is being processed.", variant: "success" });
              window.location.href = "/knowledge-base";
            })
          }
        >
          {isPending ? "Saving..." : "Save source"}
        </Button>
      </CardContent>
    </Card>
  );
}
