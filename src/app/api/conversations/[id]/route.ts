import { jsonOk, withRouteHandler } from "@/lib/errors";
import { getConversation } from "@/lib/services/conversations";
import { conversationIdSchema } from "@/lib/validators/conversation";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(_: Request, context: RouteContext) {
  return withRouteHandler(async () => {
    const params = conversationIdSchema.parse(await context.params);
    const conversation = await getConversation(params.id);
    return jsonOk(conversation);
  }, { route: "conversations-get" });
}
