"use client";

import Link from "next/link";
import type { Route } from "next";
import { useMemo, useState } from "react";
import { motion } from "framer-motion";

import { SearchFilterBar } from "@/components/app/search-filter-bar";
import { StatusBadge } from "@/components/app/status-badge";
import { Card, CardContent } from "@/components/ui/card";

export type ConversationListItem = {
  id: string;
  subject: string | null;
  status: "OPEN" | "AI_ANSWERED" | "NEEDS_HUMAN" | "RESOLVED" | "CLOSED";
  channel: string;
  customerName: string;
  lastMessagePreview: string;
  updatedAt: string;
  assignedToName?: string | null;
};

const statusOptions = [
  { label: "All statuses", value: "all" },
  { label: "Open", value: "OPEN" },
  { label: "AI answered", value: "AI_ANSWERED" },
  { label: "Needs human", value: "NEEDS_HUMAN" },
  { label: "Resolved", value: "RESOLVED" },
  { label: "Closed", value: "CLOSED" }
];

export function ConversationList({ conversations, basePath = "/inbox" }: { conversations: ConversationListItem[]; basePath?: string }) {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");

  const filtered = useMemo(() => {
    return conversations.filter((conversation) => {
      const matchesStatus = status === "all" ? true : conversation.status === status;
      const haystack = [conversation.customerName, conversation.subject, conversation.lastMessagePreview, conversation.assignedToName].join(" ").toLowerCase();
      const matchesSearch = haystack.includes(search.toLowerCase());
      return matchesStatus && matchesSearch;
    });
  }, [conversations, search, status]);

  return (
    <div className="space-y-5">
      <SearchFilterBar search={search} onSearchChange={setSearch} status={status} onStatusChange={setStatus} statuses={statusOptions} />
      <div className="space-y-4">
        {filtered.map((conversation, index) => (
          <motion.div key={conversation.id} animate={{ opacity: 1, y: 0 }} initial={{ opacity: 0, y: 10 }} transition={{ delay: index * 0.03 }}>
            <Link href={`${basePath}/${conversation.id}` as Route}>
              <Card className="transition-transform duration-200 hover:-translate-y-0.5">
                <CardContent className="p-5">
                  <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                    <div className="space-y-2">
                      <div className="flex items-center gap-3">
                        <p className="font-semibold text-slate-950">{conversation.subject || "Untitled conversation"}</p>
                        <StatusBadge status={conversation.status} />
                      </div>
                      <p className="text-sm text-slate-500">
                        {conversation.customerName} • {conversation.channel.replaceAll("_", " ").toLowerCase()}
                      </p>
                      <p className="line-clamp-2 text-sm leading-6 text-slate-600">{conversation.lastMessagePreview}</p>
                    </div>
                    <div className="text-sm text-slate-500">
                      <p>{new Date(conversation.updatedAt).toLocaleString()}</p>
                      <p className="mt-2">{conversation.assignedToName ? `Assigned to ${conversation.assignedToName}` : "Unassigned"}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </Link>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
