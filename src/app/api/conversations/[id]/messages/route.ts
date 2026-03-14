import { jsonOk, withRouteHandler } from "@/lib/errors";
import { parseJsonBody } from "@/lib/http";
import { addConversationMessage } from "@/lib/services/conversations";
import { conversationIdSchema, conversationMessageSchema } from "@/lib/validators/conversation";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function POST(request: Request, context: RouteContext) {
  return withRouteHandler(async () => {
    const params = conversationIdSchema.parse(await context.params);
    const payload = await parseJsonBody(request, conversationMessageSchema);
    const message = await addConversationMessage(params.id, payload.content);
    return jsonOk(message, { status: 201 });
  }, { route: "conversations-message" });
}
