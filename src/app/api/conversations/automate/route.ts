import { requireCurrentOrganization } from "@/lib/auth/organization";
import { jsonOk, withRouteHandler } from "@/lib/errors";
import { parseJsonBody } from "@/lib/http";
import { enqueueJob } from "@/lib/queue";
import { queueNames } from "@/lib/queue-jobs";
import { automateConversation } from "@/lib/services/conversation-automation";
import { automateConversationSchema } from "@/lib/validators/conversation";

export async function POST(request: Request) {
  return withRouteHandler(async () => {
    const payload = await parseJsonBody(request, automateConversationSchema);
    const { organization } = await requireCurrentOrganization();

    const queued = await enqueueJob(queueNames.conversationAutomation, "automate-conversation", {
      organizationId: organization.id,
      conversationId: payload.conversationId,
      customerMessage: payload.customerMessage
    }, `automate:${organization.id}:${payload.conversationId}:${payload.customerMessage.slice(0, 40)}`);

    if (queued) {
      return jsonOk({
        queued: true
      });
    }

    const response = await automateConversation({
      organizationId: organization.id,
      conversationId: payload.conversationId,
      customerMessage: payload.customerMessage
    });

    return jsonOk({
      queued: false,
      response
    });
  }, { route: "conversation-automate" });
}
