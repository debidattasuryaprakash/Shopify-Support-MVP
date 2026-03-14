"use client";

import { useState, useTransition } from "react";
import { Send } from "lucide-react";

import { useToast } from "@/components/providers/toast-provider";
import { StatusBadge } from "@/components/app/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";

export type ConversationThreadMessage = {
  id: string;
  senderType: "CUSTOMER" | "AI_AGENT" | "HUMAN_AGENT" | "SYSTEM";
  content: string;
  createdAt: string;
  metadata?: Record<string, unknown> | null;
};

export function ConversationThread({
  conversationId,
  subject,
  status,
  assignedToName,
  messages,
  onUpdated
}: {
  conversationId: string;
  subject: string | null;
  status: "OPEN" | "AI_ANSWERED" | "NEEDS_HUMAN" | "RESOLVED" | "CLOSED";
  assignedToName?: string | null;
  messages: ConversationThreadMessage[];
  onUpdated?: () => void;
}) {
  const [reply, setReply] = useState("");
  const [isPending, startTransition] = useTransition();
  const { showToast } = useToast();

  const sendReply = () => {
    if (!reply.trim()) {
      return;
    }

    startTransition(async () => {
      const response = await fetch(`/api/conversations/${conversationId}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: reply })
      });

      if (!response.ok) {
        showToast({ title: "Reply failed", description: "Please try again.", variant: "error" });
        return;
      }

      setReply("");
      showToast({ title: "Reply sent", description: "The conversation thread has been updated.", variant: "success" });
      if (onUpdated) {
        onUpdated();
      } else {
        window.location.reload();
      }
    });
  };

  const simpleAction = (path: string, label: string) => {
    startTransition(async () => {
      const response = await fetch(path, { method: "POST" });
      if (!response.ok) {
        showToast({ title: `${label} failed`, description: "Please try again.", variant: "error" });
        return;
      }

      showToast({ title: label, description: "Conversation updated.", variant: "success" });
      if (onUpdated) {
        onUpdated();
      } else {
        window.location.reload();
      }
    });
  };

  return (
    <div className="space-y-5">
      <Card>
        <CardHeader className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <CardTitle className="text-2xl">{subject || "Untitled conversation"}</CardTitle>
            <p className="mt-2 text-sm text-slate-500">{assignedToName ? `Assigned to ${assignedToName}` : "Unassigned"}</p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <StatusBadge status={status} />
            <Button disabled={isPending} onClick={() => simpleAction(`/api/conversations/${conversationId}/assign`, "Assigned to you")} variant="secondary">
              Assign to me
            </Button>
            <Button disabled={isPending} onClick={() => simpleAction(`/api/conversations/${conversationId}/resolve`, "Resolved")} variant="secondary">
              Resolve
            </Button>
            <Button disabled={isPending} onClick={() => simpleAction(`/api/conversations/${conversationId}/close`, "Closed")} variant="outline">
              Close
            </Button>
          </div>
        </CardHeader>
      </Card>

      <Card>
        <CardContent className="space-y-4 p-6">
          {messages.map((message) => (
            <div
              key={message.id}
              className={`max-w-3xl rounded-[1.75rem] px-5 py-4 ${message.senderType === "CUSTOMER" ? "bg-slate-100 text-slate-900" : "ml-auto bg-sky-600 text-white"}`}
            >
              <p className="text-xs uppercase tracking-[0.18em] opacity-70">{message.senderType.replaceAll("_", " ")}</p>
              <p className="mt-2 whitespace-pre-wrap text-sm leading-7">{message.content}</p>
              <p className="mt-3 text-xs opacity-70">{new Date(message.createdAt).toLocaleString()}</p>
            </div>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardContent className="space-y-4 p-6">
          <Textarea placeholder="Write a manual reply..." value={reply} onChange={(event) => setReply(event.target.value)} />
          <Button disabled={isPending} onClick={sendReply}>
            <Send className="mr-2 h-4 w-4" />
            Send reply
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
