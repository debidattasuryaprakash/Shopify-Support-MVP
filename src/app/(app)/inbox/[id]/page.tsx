import { ConversationThread } from "@/components/app/conversation-thread";
import { getConversation } from "@/lib/services/conversations";

export default async function ConversationDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const conversation = await getConversation(id);

  return (
    <ConversationThread
      assignedToName={conversation.assignedTo?.name ?? null}
      conversationId={conversation.id}
      messages={conversation.messages.map((message) => ({
        id: message.id,
        senderType: message.senderType,
        content: message.content,
        createdAt: message.createdAt.toISOString(),
        metadata: (message.metadata as Record<string, unknown> | null) ?? null
      }))}
      onUpdated={undefined}
      status={conversation.status}
      subject={conversation.subject}
    />
  );
}
