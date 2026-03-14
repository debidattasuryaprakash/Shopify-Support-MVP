import { EmptyState } from "@/components/app/empty-state";
import { ConversationList } from "@/components/app/conversation-list";
import { listConversations } from "@/lib/services/conversations";

export default async function InboxPage() {
  const conversations = await listConversations({});

  if (!conversations.length) {
    return <EmptyState title="Inbox is empty" description="New chat widget conversations and manual replies will appear here." />;
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-4xl font-semibold text-slate-950">Inbox</h1>
        <p className="mt-2 text-slate-600">Search, filter, assign, and resolve support conversations across channels.</p>
      </div>
      <ConversationList
        conversations={conversations.map((conversation) => ({
          id: conversation.id,
          subject: conversation.subject,
          status: conversation.status,
          channel: conversation.channel,
          customerName: [conversation.customer?.firstName, conversation.customer?.lastName].filter(Boolean).join(" ") || conversation.customer?.email || "Anonymous visitor",
          lastMessagePreview: conversation.messages[0]?.content ?? "No messages yet",
          updatedAt: conversation.updatedAt.toISOString(),
          assignedToName: conversation.assignedTo?.name ?? null
        }))}
      />
    </div>
  );
}
