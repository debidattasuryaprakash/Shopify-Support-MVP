import { jsonOk, withRouteHandler } from "@/lib/errors";
import { assignConversationToCurrentUser } from "@/lib/services/conversations";
import { conversationIdSchema } from "@/lib/validators/conversation";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function POST(_: Request, context: RouteContext) {
  return withRouteHandler(async () => {
    const params = conversationIdSchema.parse(await context.params);
    const result = await assignConversationToCurrentUser(params.id);
    return jsonOk(result);
  }, { route: "conversations-assign" });
}
